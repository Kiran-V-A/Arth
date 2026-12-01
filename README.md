# ArthSaathi (ಅರ್ಥಸಾಥಿ)

> **Replace monthly budgeting with a daily rolling liquidity engine that answers:**
> *"How much can I safely spend today without jeopardizing upcoming bills?"*

An offline-first, Kannada/English, voice-enabled personal finance MVP built for India's informal and gig workers (delivery riders, auto drivers, flower/street vendors, daily-wage earners in Karnataka).

---

## Monorepo Structure

```text
arthisathi/
  mobile/          # Expo SDK 58 (React Native, TypeScript strict, Expo Router, Drizzle + SQLite)
    app/           # (onboarding), (tabs)/index|ledger|bills|simulate, voice-modal, sms-modal, settings, lock
    src/
      core/        # Pure TS logic: safeToSpend, simulator, forecaster, smsParser, voiceParserMock, money
      db/          # Drizzle schema, SQLCipher-ready client, migrations, repositories, Ramesh/Lakshmi demo seeds
      services/    # Interfaces + mock/real: auth, voice, smsInbox, api, sync, notifications, appLock, tts, pdfExport
      store/       # Zustand store + derived selectors
      i18n/        # en.json, kn.json (100% key parity verified by Jest)
      theme/       # WCAG AA (>= 4.5:1) palette & typography (Noto Sans Kannada + Nunito)
      components/  # StatusRing, ForecastStrip, MicFab, WaveForm, TransactionRow, BillCard, LanguageToggle
    __tests__/     # Jest unit tests (core logic, WCAG AA contrast, i18n parity)
  backend/         # FastAPI (Python 3.12, SQLAlchemy 2, Alembic, Pydantic v2, scikit-learn GBDT, Docker)
  docs/            # ASSUMPTIONS.md, ARCHITECTURE.md, API.md
```

---

## Exact Commands to Run Everything

### 1. Mobile App (Runs 100% Offline with Mocks by Default)
```bash
cd mobile
cp .env.example .env
npm install
npx expo start
```
Press `a` for Android emulator or scan the QR code in Expo Go.
- **Mock Phone OTP**: Enter any 10-digit number and OTP `123456`.
- **Expo Go vs. Dev Build**:
  - **Works in Expo Go**: Onboarding, Home, Safe-to-Spend, Ledger, Bills & Reserves, Resilience Simulator, Kannada/English toggle, Voice recording + Mock Kanglish parser, SMS paste/share parser, TTS read-aloud, PDF export, Demo Data seeding.
  - **Requires an Expo Dev / Preview Build (`eas build`)**: SQLCipher native DB encryption (`useSQLCipher: true`), real Firebase Phone OTP, and automatic Android `READ_SMS` inbox reading.

### 2. Mobile Tests, Typecheck & Lint
```bash
cd mobile
npm run typecheck   # tsc --noEmit
npm run lint        # eslint . (0 errors, 0 warnings)
npm test            # jest (53 unit tests across 9 suites)
```

### 3. FastAPI Backend (Local SQLite Dev Mode)
```bash
cd backend
cp .env.example .env
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 4. Backend Tests (pytest)
```bash
cd backend
PYTHONPATH=. .venv/bin/pytest -v
```

### 5. Backend + PostgreSQL 16 via Docker Compose
```bash
cd backend
docker compose up --build
```
API runs at `http://localhost:8000/docs`.

### 6. Build Android Preview APK (arm64-v8a, R8 minified)
```bash
cd mobile
npx eas-cli login
npx eas-cli build -p android --profile preview
```
*(Or locally with Android SDK + JDK installed: `npx eas-cli build -p android --profile preview --local`.)*

---

## 3-Minute Demo Script (Ramesh Persona)

1. **Seed Ramesh's 24-Day Data (0:00–0:20)**
   - Complete onboarding (or skip via OTP `123456`), tap the gear icon (Settings) → **long-press `ArthSaathi • Version 1.0.0`** at the bottom → select **Ramesh (Delivery Rider, 24d history)**.
   - App loads Ramesh's ₹12,500 combined balance (Cash ₹3,600 + UPI ₹8,900), Room Rent (₹5,500 due in 6 days), Bike EMI (₹3,800), BESCOM bill, and 24 days of Swiggy/Zomato earnings + petrol logs.
2. **Home & Safe-to-Spend + Instant Kannada Toggle (0:20–0:55)**
   - Point out the bold **Safe-to-Spend Today** ring, status badge, one-line insight for Room Rent, and 7-day forecast bar strip.
   - Tap **`ಕನ್ನಡ | EN`** in the top-right: every visible string switches instantly to Kannada (`ನನ್ನ ದಿನದ ಲೆಕ್ಕ`). Tap **ಓದಿ ಕೇಳಿ (Read Aloud)** to hear the TTS summary.
3. **Voice Entry in Kanglish → Instant Safe-to-Spend Update (0:55–1:40)**
   - Tap the central floating **Mic FAB** → accept the DPDP Act 2023 consent screen → hold the mic (or tap `"Petrol ge nooru ippathu rupayi kharchu aayitu"`).
   - Confirm parsed chips: **Expense • ₹120 • Fuel • Cash** → tap **Save Entry**.
   - Return to Home: Balance and Safe-to-Spend recalculate immediately!
4. **Bills Ring-Fencing & SMS 1-Tap Import (1:40–2:15)**
   - Open **Bills** tab → tap **Lock ₹100** on Room Rent to watch the reserve progress bar advance.
   - Open **SMS** from Home → tap a sample HDFC/Swiggy SMS → **1-Tap Confirm & Save**.
5. **Resilience Simulator & PDF Proof (2:15–3:00)**
   - Open **Simulate** tab → drag **Unplanned Work Loss** to 5 days and **Daily Micro-Savings** to ₹60/day → watch zero-balance date, shortfall, and 30/60/90-day runway extension update live (<5 ms). Tap **Accept & Set Goal**.
   - Open **Settings** → tap **Export Income Statement (PDF)** to generate a shareable 3-month income proof.

---

## Documentation
- [docs/ASSUMPTIONS.md](docs/ASSUMPTIONS.md) — Engineering assumptions, Expo Go vs Dev Build matrix, DPDP Act 2023 notes
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — System architecture & APK size optimization
- [docs/API.md](docs/API.md) — FastAPI REST endpoints & sync protocol
