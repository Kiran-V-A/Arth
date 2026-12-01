from typing import Literal
from pydantic import BaseModel, Field


class AuthVerifyRequest(BaseModel):
    phone: str = Field(..., min_length=10, max_length=15)
    otp: str = Field(..., min_length=6, max_length=6)


class AuthVerifyResponse(BaseModel):
    user_id: str
    phone: str
    access_token: str
    token_type: str = "bearer"


class ProfileSchema(BaseModel):
    id: str
    phone: str
    name: str
    occupation: str
    payout_frequency: str
    language: Literal["en", "kn"]
    emergency_goal_paise: int
    lookahead_days: int


class ProfileUpdateRequest(BaseModel):
    name: str | None = None
    occupation: str | None = None
    payout_frequency: str | None = None
    language: Literal["en", "kn"] | None = None
    emergency_goal_paise: int | None = Field(default=None, ge=0)
    lookahead_days: int | None = Field(default=None, ge=1, le=60)


class SyncTransactionItem(BaseModel):
    id: str
    type: Literal["income", "expense"]
    amount_paise: int = Field(..., ge=0)
    category: str
    payment_mode: Literal["cash", "upi"]
    note: str | None = None
    source: Literal["manual", "voice", "sms"] = "manual"
    occurred_at: str
    updated_at: str
    deleted_at: str | None = None


class SyncBillItem(BaseModel):
    id: str
    title: str
    amount_paise: int = Field(..., ge=0)
    due_date: str
    recurrence: Literal["none", "weekly", "monthly"] = "monthly"
    reserved_paise: int = Field(default=0, ge=0)
    status: Literal["unpaid", "paid"] = "unpaid"
    updated_at: str
    deleted_at: str | None = None


class SyncWalletPayload(BaseModel):
    cash_paise: int
    digital_paise: int
    updated_at: str


class SyncPushRequest(BaseModel):
    idempotency_key: str | None = None
    transactions: list[SyncTransactionItem] = []
    bills: list[SyncBillItem] = []
    wallets: SyncWalletPayload | None = None


class SyncPushResponse(BaseModel):
    accepted_transaction_ids: list[str]
    accepted_bill_ids: list[str]
    server_time: str


class SyncPullResponse(BaseModel):
    transactions: list[SyncTransactionItem]
    bills: list[SyncBillItem]
    wallets: SyncWalletPayload | None
    server_time: str


class VoiceParseResponse(BaseModel):
    transcript: str
    type: Literal["income", "expense"]
    amount_paise: int | None
    category: str
    payment_mode: Literal["cash", "upi"]
    confidence: float = Field(..., ge=0.0, le=1.0)


class DailyForecastPointSchema(BaseModel):
    date_iso: str
    day_of_week: int
    min_paise: int
    expected_paise: int
    max_paise: int


class ForecastResponse(BaseModel):
    status: Literal["ok", "insufficient_data"]
    days_of_data: int
    total_min_paise: int
    total_expected_paise: int
    total_max_paise: int
    confidence: Literal["low", "medium", "high"]
    source: Literal["on_device_dow", "backend_ml"]
    daily: list[DailyForecastPointSchema]
