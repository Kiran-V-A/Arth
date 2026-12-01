# ArthSaathi Backend API Reference

Base URL (local): `http://localhost:8000`
All monetary fields use **integer paise** (`1 INR = 100 paise`).
Protected endpoints require `Authorization: Bearer <access_token>`.

## Endpoints

### `GET /health`
Health check returning `{ "status": "ok", "service": "arthsaathi-api", "mocks": true }`.

### `POST /auth/verify`
Verifies 6-digit phone OTP (mock OTP: `123456` when `USE_MOCKS=true`) and returns a signed HS256 bearer token.
- Request: `{ "phone": "9845012345", "otp": "123456" }`
- Response: `{ "user_id": "...", "phone": "9845012345", "access_token": "...", "token_type": "bearer" }`

### `GET /profile` | `PUT /profile`
Reads or updates user profile (`name`, `occupation`, `payout_frequency`, `language`, `emergency_goal_paise`, `lookahead_days`).

### `POST /sync/push`
Idempotent last-write-wins sync push for offline transactions, bills, and wallet balances.
- Conflict resolution: compares `updated_at` ISO timestamps; soft deletes propagated via `deleted_at`.

### `GET /sync/pull?since=<ISO8601>`
Returns all transactions, bills, and wallets updated after `since` (or full snapshot if omitted).

### `POST /voice/parse`
Multipart upload (`audio` file + `language` form field `kn` | `en`).
- Pipeline: `ASRProvider` (Mock / Bhashini / Sarvam AI) → `IntentExtractor` (Mock / Gemini Flash JSON-only with defensive markdown fence stripping + Pydantic validation).
- Response: `{ "transcript", "type", "amount_paise", "category", "payment_mode", "confidence" }`

### `GET /forecast?days=7`
Returns 7-day income forecast (`total_min_paise`, `total_expected_paise`, `total_max_paise`, `confidence`, `daily[]`).
- `< 7` days of income data: `status: "insufficient_data"`
- `7–20` days: day-of-week historical average
- `21+` days: `GradientBoostingRegressor` ML model (`source: "backend_ml"`)

### `DELETE /me`
DPDP Act 2023 Right to Erasure: permanently deletes the user, wallets, transactions, and bills (`204 No Content`).
