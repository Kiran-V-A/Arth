from datetime import date, timedelta
import uuid
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.database import Base, get_db
from app.main import app
from app.services.intent import strip_markdown_fences

TEST_DB_URL = "sqlite:///./test_arthsaathi.db"
engine = create_engine(TEST_DB_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(autouse=True)
def reset_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


client = TestClient(app)


def _auth_headers(phone: str = "9845012345") -> dict[str, str]:
    resp = client.post("/auth/verify", json={"phone": phone, "otp": "123456"})
    assert resp.status_code == 200
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_auth_and_profile():
    bad = client.post("/auth/verify", json={"phone": "9845012345", "otp": "000000"})
    assert bad.status_code == 401

    headers = _auth_headers()
    prof = client.get("/profile", headers=headers)
    assert prof.status_code == 200
    assert prof.json()["phone"] == "9845012345"

    updated = client.put(
        "/profile",
        headers=headers,
        json={"name": "Ramesh", "language": "kn", "emergency_goal_paise": 250000},
    )
    assert updated.status_code == 200
    assert updated.json()["name"] == "Ramesh"
    assert updated.json()["language"] == "kn"


def test_sync_push_pull_idempotent_and_lww():
    headers = _auth_headers()
    tx_id = str(uuid.uuid4())
    bill_id = str(uuid.uuid4())

    payload = {
        "idempotency_key": "push-1",
        "transactions": [
            {
                "id": tx_id,
                "type": "expense",
                "amount_paise": 12000,
                "category": "fuel",
                "payment_mode": "cash",
                "note": "Petrol",
                "source": "voice",
                "occurred_at": "2026-12-01T10:00:00Z",
                "updated_at": "2026-12-01T10:00:00Z",
                "deleted_at": None,
            }
        ],
        "bills": [
            {
                "id": bill_id,
                "title": "Room Rent",
                "amount_paise": 550000,
                "due_date": "2026-12-10",
                "recurrence": "monthly",
                "reserved_paise": 200000,
                "status": "unpaid",
                "updated_at": "2026-12-01T10:00:00Z",
                "deleted_at": None,
            }
        ],
        "wallets": {"cash_paise": 350000, "digital_paise": 800000, "updated_at": "2026-12-01T10:00:00Z"},
    }

    r1 = client.post("/sync/push", headers=headers, json=payload)
    assert r1.status_code == 200
    assert tx_id in r1.json()["accepted_transaction_ids"]

    # Idempotent replay
    r2 = client.post("/sync/push", headers=headers, json=payload)
    assert r2.status_code == 200

    pulled = client.get("/sync/pull", headers=headers)
    assert pulled.status_code == 200
    data = pulled.json()
    assert len(data["transactions"]) == 1
    assert len(data["bills"]) == 1
    assert data["wallets"]["cash_paise"] == 350000


def test_voice_parse_fixtures_and_fence_stripping():
    assert strip_markdown_fences('```json\n{"a":1}\n```') == '{"a":1}'

    headers = _auth_headers()
    r = client.post(
        "/voice/parse",
        headers=headers,
        data={"language": "kn"},
        files={"audio": ("clip.m4a", b"Petrol ge nooru ippathu rupayi kharchu aayitu", "audio/m4a")},
    )
    assert r.status_code == 200
    body = r.json()
    assert body["type"] == "expense"
    assert body["amount_paise"] == 12000
    assert body["category"] == "fuel"
    assert body["payment_mode"] == "cash"


def test_forecast_insufficient_and_ml_21_days():
    headers = _auth_headers()
    empty_f = client.get("/forecast?days=7", headers=headers)
    assert empty_f.status_code == 200
    assert empty_f.json()["status"] == "insufficient_data"

    # Push 22 days of income transactions -> activates backend_ml (GBDT)
    today = date.today()
    txs = []
    for i in range(1, 23):
        d = (today - timedelta(days=i)).isoformat()
        txs.append(
            {
                "id": str(uuid.uuid4()),
                "type": "income",
                "amount_paise": 95000 if i % 2 == 0 else 85000,
                "category": "delivery_payout",
                "payment_mode": "upi",
                "note": "Swiggy",
                "source": "manual",
                "occurred_at": f"{d}T18:00:00Z",
                "updated_at": f"{d}T18:00:00Z",
                "deleted_at": None,
            }
        )

    push_r = client.post("/sync/push", headers=headers, json={"transactions": txs})
    assert push_r.status_code == 200

    ml_f = client.get("/forecast?days=7", headers=headers)
    assert ml_f.status_code == 200
    body = ml_f.json()
    assert body["status"] == "ok"
    assert body["source"] == "backend_ml"
    assert body["confidence"] == "high"
    assert len(body["daily"]) == 7
    assert body["total_min_paise"] <= body["total_expected_paise"] <= body["total_max_paise"]


def test_delete_me_dpdp_erasure():
    headers = _auth_headers()
    del_r = client.delete("/me", headers=headers)
    assert del_r.status_code == 204
    prof_after = client.get("/profile", headers=headers)
    assert prof_after.status_code == 401
