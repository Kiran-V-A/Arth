# ArthSaathi — Assumptions & Architectural Decisions

This document records all engineering assumptions, pragmatic trade-offs, and deviations from or clarifications of the MVP specification.

## 1. Repository & Assets
- **Workspace root**: The workspace directory is `/Users/karthikm/Desktop/arthisathi` (containing `mobile/`, `backend/`, `docs/`, and the provided `assets/` folder).
- **Provided assets**: Selected SVGs from `assets/icons/` (`app_onboarding/`, `page_states/`, `avatars/`, `currency_flags/inr.svg`, and category icons from `supported_selectable_icons/`) and the provided `Nunito` font family (`assets/fonts/Nunito/`) are copied into `mobile/assets/` so the app bundles only what it uses (avoiding ~150 unused currency flag SVGs to keep APK size minimal).
- **Fonts**: Paired `@expo-google-fonts/noto-sans-kannada` (for crisp Kannada script rendering) with the provided `Nunito` Latin font (`Regular`, `Medium`, `SemiBold`, `Bold`), loaded via `expo-font` before hiding the splash screen.

## 2. Mobile Runtime: Expo Go vs. Development Build
- `EXPO_PUBLIC_USE_MOCKS=true` is the default so the entire app runs end-to-end with zero API keys and zero network connectivity.
- **Works in Expo Go**:
  - Full offline Ledger, Safe-to-Spend engine, Bills & Reserves, Resilience Simulator, Kannada/English toggle, Onboarding with MockAuthProvider (any 10-digit phone, OTP `123456`), Voice recording + Mock ASR/Kanglish parser, SMS paste/share parser, local notifications (Android), TTS read-aloud (`expo-speech`), PDF export (`expo-print` + `expo-sharing`), and Demo Data seeding (Ramesh & Lakshmi).
  - SQLite via `expo-sqlite` works in Expo Go without SQLCipher encryption; SQLCipher key derivation (`PRAGMA key`) is enabled automatically when running in a dev/preview/production native build where `useSQLCipher: true` is compiled in.
- **Requires a Development / Preview Native Build (`eas build`)**:
  - **SQLCipher database encryption** (`expo-sqlite` config plugin with `useSQLCipher: true`).
  - **Real Firebase Phone OTP** (`@react-native-firebase/auth` — implemented behind `AuthProvider` as an optional documented provider, not installed as a native dependency by default so Expo Go compatibility is preserved).
  - **Automatic Android SMS Inbox Reading** (`READ_SMS` permission + native module — Google Play restricts `READ_SMS` for most apps; therefore implemented behind `SmsInboxReader` interface with a mock implementation by default, while the universal "Paste / Share SMS" path works everywhere).

## 3. Core Financial Engine
- **Integer paise everywhere**: All monetary amounts in `src/core/`, SQLite/Postgres DB, Zustand stores, and API payloads are stored as signed/unsigned integer paise (`1 INR = 100 paise`). Formatting to `₹` with Indian (`en-IN`) digit grouping happens strictly at the UI edge (`formatINR`).
- **Safe-to-Spend formula**:
  - `S_today = max(0, floor((B_liquid - SUM(E_fixed_i) - R_emergency) / D_horizon))`
  - `B_liquid = cash_balance_paise + digital_balance_paise`.
  - `E_fixed_i` sums the remaining unpaid amount `max(0, bill.amount_paise - bill.reserved_paise)` for unpaid bills due within `[today, today + lookaheadDays]` (and overdue unpaid bills), plus already-ring-fenced reserves (`bill.reserved_paise`) are deducted from spendable liquidity so ring-fenced money cannot be double-counted as free cash. Equivalently, total committed bill obligation in window = `SUM(bill.amount_paise)` for unpaid bills in window + `SUM(bill.reserved_paise)` for unpaid bills outside the window that the user already locked.
  - `D_horizon` is `max(1, min(lookaheadDays, daysUntilNextPayout))` when a payout date is known, otherwise `max(1, lookaheadDays)`.
  - **Status thresholds** (centralized in `src/core/config.ts`):
    - `red` (Bill Deficit Risk): `B_liquid < totalBillObligationsInWindow` OR `S_today === 0`.
    - `amber` (Tight Margin): `S_today > 0` and `S_today < 30000` (₹300/day) OR `(B_liquid - totalBillObligationsInWindow) < R_emergency`.
    - `green` (On Track): otherwise.
- **Resilience Simulator**:
  - Uses trailing 30-day average daily expense (falling back to ₹350/day if no history) and average daily income (falling back to ₹750/day if no history) plus upcoming 30-day bills.
  - Deterministic, pure synchronous math (<5 ms), wrapped in `useMemo`.
- **Income Forecaster**:
  - `< 7` distinct days of income data: returns `status: 'insufficient_data'`.
  - `7–20` days (or offline): on-device day-of-week averages with min/expected/max bands and confidence indicator (`low` for 7-13 days, `medium` for 14-20 days, `high` for 21+ days).
  - `21+` days online: calls backend `GET /forecast?days=7` (LightGBM / scikit-learn GradientBoostingRegressor fallback), gracefully falling back to on-device day-of-week averages if offline or unreachable.

## 4. Security, Privacy & DPDP Act 2023
- No secret API keys exist in `mobile/` or in any `EXPO_PUBLIC_*` variable.
- Backend holds ASR (Bhashini/Sarvam) and Gemini Flash keys via server-side environment variables, with mock fallbacks when unset.
- Raw SMS bodies are parsed strictly on-device in `src/core/smsParser.ts`; only user-confirmed structured transactions are persisted and synced.
- PIN fallback is hashed with SHA-256 + per-device random salt via `expo-crypto` and stored in `expo-secure-store`.
- One-tap "Delete All My Data" wipes local SQLite tables, SecureStore keys, and calls `DELETE /me` on the backend when online.

## 5. Backend & Database
- FastAPI + SQLAlchemy 2.0 + Alembic + Pydantic v2.
- Uses SQLite (`sqlite:///./arthsaathi.db`) by default for zero-friction local development and pytest; switches to PostgreSQL 16 via `DATABASE_URL` in Docker / production.
- Auth tokens: `POST /auth/verify` issues a signed HMAC-SHA256 bearer token (using `JWT_SECRET` env var) verified on protected endpoints; in mock mode (`USE_MOCKS=true`), accepts OTP `123456`.
- Forecasting ML: uses `scikit-learn` / `lightgbm` (with automatic fallback to scikit-learn `GradientBoostingRegressor` / day-of-week model if `lightgbm` native lib is unavailable on a given architecture).

## 6. APK Size & Build Configuration
- `eas.json` configures `development`, `preview` (Android APK, `arm64-v8a` only via Gradle property / `expo-build-properties`), and `production` profiles with R8 minification (`enableMinifyInReleaseBuilds: true`) and resource shrinking (`enableShrinkResourcesInReleaseBuilds: true`).
- Note: Running `eas build` requires an authenticated Expo account and EAS cloud build quota (or local Android SDK + JDK for `--local`). We configure everything ready to build and document the exact command and expected size breakdown in `README.md`.
