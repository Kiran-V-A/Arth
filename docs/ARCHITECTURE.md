# ArthSaathi — System Architecture

## Overview
ArthSaathi is an **offline-first** mobile personal finance application designed for Karnataka's informal and gig workforce. All core financial calculations (Safe-to-Spend, Resilience Simulator, On-Device Income Forecaster, Kanglish Voice Parser, and Indian Bank/UPI SMS Parser) live in pure TypeScript under `mobile/src/core/` with zero React Native dependencies, guaranteeing sub-10ms deterministic computation and 100% offline availability.

```
[Mobile UI (Expo Router + Zustand)]
   ├── Pure Core Engine (mobile/src/core/)  <-- integer paise everywhere
   ├── Local Encrypted DB (expo-sqlite + Drizzle ORM + SQLCipher key in expo-secure-store)
   ├── Voice Pipeline (expo-audio -> Mock / Backend ASR + Gemini Flash)
   ├── SMS Parser (on-device only; raw SMS never leaves phone)
   └── Sync Queue (NetInfo + AppState foreground -> FastAPI /sync/push & /sync/pull)
            │
            ▼ (TLS + HS256 Bearer Token)
[FastAPI Backend (backend/app/)]
   ├── SQLAlchemy 2 + Alembic (SQLite dev / PostgreSQL 16 Docker & prod)
   ├── ASRProvider (Mock | Bhashini | Sarvam AI)
   ├── IntentExtractor (Mock | Gemini 2.0 Flash JSON-only + Pydantic validation)
   └── Forecaster (Day-of-week <21d | GradientBoostingRegressor ML >=21d)
```

## Security & DPDP Act 2023 Compliance
- **Zero secrets on client**: Gemini, Bhashini, and Sarvam keys live strictly on the backend.
- **Encrypted local storage**: SQLCipher enabled via `expo-sqlite` config plugin (`useSQLCipher: true`); 256-bit key generated once via `expo-crypto` and stored in `expo-secure-store`.
- **On-device SMS parsing**: Raw SMS bodies are parsed locally in `src/core/smsParser.ts` and never transmitted.
- **Explicit Consent**: Dedicated Kannada + English consent screens precede microphone and SMS usage.
- **Right to Erasure**: Settings -> "Delete All My Data" wipes local SQLite + SecureStore and calls `DELETE /me`.

## APK Size Optimization Strategy
- `eas.json` (`preview` profile) compiles `arm64-v8a` only via `-PreactNativeArchitectures=arm64-v8a`.
- `expo-build-properties` enables Android R8 minification (`enableMinifyInReleaseBuilds: true`) and resource shrinking (`enableShrinkResourcesInReleaseBuilds: true`).
- Only used SVG assets and Nunito font weights were copied into `mobile/assets/` (avoiding ~150 unused currency flag assets).
- Hermes JS engine is enabled by default.
- Typical Expo SDK 58 + Hermes + SQLCipher + Reanimated + SVG `arm64-v8a` minified APK lands around **22–28 MB** depending on SQLCipher native `.so` size.
