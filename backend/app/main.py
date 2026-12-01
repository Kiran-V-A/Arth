from datetime import datetime, timezone
import uuid
from fastapi import Depends, FastAPI, File, Form, HTTPException, Query, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import delete, select
from sqlalchemy.orm import Session
from app.auth import create_access_token, get_current_user
from app.config import settings
from app.database import Base, engine, get_db
from app.models import Bill, Transaction, User, Wallet
from app.schemas import (
    AuthVerifyRequest,
    AuthVerifyResponse,
    ForecastResponse,
    ProfileSchema,
    ProfileUpdateRequest,
    SyncBillItem,
    SyncPullResponse,
    SyncPushRequest,
    SyncPushResponse,
    SyncTransactionItem,
    SyncWalletPayload,
    VoiceParseResponse,
)
from app.services.asr import get_asr_provider
from app.services.forecaster import compute_income_forecast
from app.services.intent import get_intent_extractor

Base.metadata.create_all(bind=engine)

app = FastAPI(title="ArthSaathi API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


@app.get("/health")
def health():
    return {"status": "ok", "service": "arthsaathi-api", "mocks": settings.use_mocks}


@app.post("/auth/verify", response_model=AuthVerifyResponse)
def auth_verify(body: AuthVerifyRequest, db: Session = Depends(get_db)):
    cleaned_phone = "".join(ch for ch in body.phone if ch.isdigit())
    if len(cleaned_phone) < 10:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid phone number")
    if settings.use_mocks and body.otp != "123456":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid OTP")

    user = db.execute(select(User).where(User.phone == cleaned_phone)).scalar_one_or_none()
    now = _now_iso()
    if not user:
        user = User(
            id=str(uuid.uuid4()),
            phone=cleaned_phone,
            name="",
            occupation="delivery_rider",
            payout_frequency="weekly",
            language="en",
            emergency_goal_paise=200000,
            lookahead_days=14,
            created_at=now,
            updated_at=now,
        )
        db.add(user)
        db.add(Wallet(id=f"{user.id}:cash", user_id=user.id, kind="cash", balance_paise=0, updated_at=now))
        db.add(Wallet(id=f"{user.id}:digital", user_id=user.id, kind="digital", balance_paise=0, updated_at=now))
        db.commit()

    token = create_access_token(user.id, user.phone)
    return AuthVerifyResponse(user_id=user.id, phone=user.phone, access_token=token)


@app.get("/profile", response_model=ProfileSchema)
def get_profile(user: User = Depends(get_current_user)):
    return ProfileSchema(
        id=user.id,
        phone=user.phone,
        name=user.name,
        occupation=user.occupation,
        payout_frequency=user.payout_frequency,
        language="kn" if user.language == "kn" else "en",
        emergency_goal_paise=user.emergency_goal_paise,
        lookahead_days=user.lookahead_days,
    )


@app.put("/profile", response_model=ProfileSchema)
def update_profile(
    body: ProfileUpdateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    for field, value in body.model_dump(exclude_none=True).items():
        setattr(user, field, value)
    user.updated_at = _now_iso()
    db.add(user)
    db.commit()
    db.refresh(user)
    return get_profile(user)


@app.post("/sync/push", response_model=SyncPushResponse)
def sync_push(
    body: SyncPushRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    accepted_tx: list[str] = []
    accepted_bills: list[str] = []

    # Last-write-wins by updated_at timestamp + idempotent upsert by UUID
    for item in body.transactions:
        existing = db.get(Transaction, item.id)
        if existing and existing.user_id != user.id:
            continue
        if existing is None:
            db.add(Transaction(user_id=user.id, **item.model_dump()))
            accepted_tx.append(item.id)
        elif item.updated_at >= existing.updated_at:
            for k, v in item.model_dump().items():
                setattr(existing, k, v)
            accepted_tx.append(item.id)
        else:
            accepted_tx.append(item.id)

    for b in body.bills:
        existing_b = db.get(Bill, b.id)
        if existing_b and existing_b.user_id != user.id:
            continue
        if existing_b is None:
            db.add(Bill(user_id=user.id, **b.model_dump()))
            accepted_bills.append(b.id)
        elif b.updated_at >= existing_b.updated_at:
            for k, v in b.model_dump().items():
                setattr(existing_b, k, v)
            accepted_bills.append(b.id)
        else:
            accepted_bills.append(b.id)

    if body.wallets is not None:
        for kind, bal in [("cash", body.wallets.cash_paise), ("digital", body.wallets.digital_paise)]:
            w_id = f"{user.id}:{kind}"
            w = db.get(Wallet, w_id)
            if w is None:
                db.add(
                    Wallet(
                        id=w_id,
                        user_id=user.id,
                        kind=kind,
                        balance_paise=bal,
                        updated_at=body.wallets.updated_at,
                    )
                )
            elif body.wallets.updated_at >= w.updated_at:
                w.balance_paise = bal
                w.updated_at = body.wallets.updated_at

    db.commit()
    return SyncPushResponse(
        accepted_transaction_ids=accepted_tx,
        accepted_bill_ids=accepted_bills,
        server_time=_now_iso(),
    )


@app.get("/sync/pull", response_model=SyncPullResponse)
def sync_pull(
    since: str | None = Query(default=None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    tx_stmt = select(Transaction).where(Transaction.user_id == user.id)
    bill_stmt = select(Bill).where(Bill.user_id == user.id)
    if since:
        tx_stmt = tx_stmt.where(Transaction.updated_at > since)
        bill_stmt = bill_stmt.where(Bill.updated_at > since)

    tx_rows = db.execute(tx_stmt).scalars().all()
    bill_rows = db.execute(bill_stmt).scalars().all()
    wallet_rows = db.execute(select(Wallet).where(Wallet.user_id == user.id)).scalars().all()

    wallets_payload = None
    if wallet_rows:
        cash = next((w.balance_paise for w in wallet_rows if w.kind == "cash"), 0)
        digital = next((w.balance_paise for w in wallet_rows if w.kind == "digital"), 0)
        latest = max(w.updated_at for w in wallet_rows)
        wallets_payload = SyncWalletPayload(cash_paise=cash, digital_paise=digital, updated_at=latest)

    return SyncPullResponse(
        transactions=[
            SyncTransactionItem(
                id=t.id,
                type=t.type,  # type: ignore[arg-type]
                amount_paise=t.amount_paise,
                category=t.category,
                payment_mode=t.payment_mode,  # type: ignore[arg-type]
                note=t.note,
                source=t.source,  # type: ignore[arg-type]
                occurred_at=t.occurred_at,
                updated_at=t.updated_at,
                deleted_at=t.deleted_at,
            )
            for t in tx_rows
        ],
        bills=[
            SyncBillItem(
                id=b.id,
                title=b.title,
                amount_paise=b.amount_paise,
                due_date=b.due_date,
                recurrence=b.recurrence,  # type: ignore[arg-type]
                reserved_paise=b.reserved_paise,
                status=b.status,  # type: ignore[arg-type]
                updated_at=b.updated_at,
                deleted_at=b.deleted_at,
            )
            for b in bill_rows
        ],
        wallets=wallets_payload,
        server_time=_now_iso(),
    )


@app.post("/voice/parse", response_model=VoiceParseResponse)
async def voice_parse(
    audio: UploadFile = File(...),
    language: str = Form(default="kn"),
    _user: User = Depends(get_current_user),
):
    audio_bytes = await audio.read()
    asr = get_asr_provider()
    transcript = await asr.transcribe(audio_bytes, language=language)
    extractor = get_intent_extractor()
    return await extractor.extract(transcript)


@app.get("/forecast", response_model=ForecastResponse)
def get_forecast(
    days: int = Query(default=7, ge=1, le=14),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    tx_rows = db.execute(select(Transaction).where(Transaction.user_id == user.id)).scalars().all()
    return compute_income_forecast(list(tx_rows), days=days)


@app.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
def delete_me(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """DPDP Act 2023 Right to Erasure: permanently deletes all user records."""
    db.execute(delete(Transaction).where(Transaction.user_id == user.id))
    db.execute(delete(Bill).where(Bill.user_id == user.id))
    db.execute(delete(Wallet).where(Wallet.user_id == user.id))
    db.execute(delete(User).where(User.id == user.id))
    db.commit()
    return None
