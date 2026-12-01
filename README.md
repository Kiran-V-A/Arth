# ArthSaathi (ಅರ್ಥಸಾಥಿ)

An offline-first, Kannada/English, voice-enabled personal finance app for India's informal and gig workers.

> **Product in one line**: Replace monthly budgeting with a daily rolling liquidity engine that answers: *"How much can I safely spend today without jeopardizing upcoming bills?"*

## Repository Structure

```
arthsaathi/
  mobile/          # Expo (React Native, TypeScript strict, Expo Router)
  backend/         # FastAPI (Python 3.12, SQLAlchemy 2, Alembic, Pydantic v2)
  docs/            # ASSUMPTIONS.md, ARCHITECTURE.md, API.md
  assets/          # Provided SVG icons and Nunito fonts
```

## Quick Start

### Mobile App (runs offline with mocks by default)
```bash
cd mobile
cp .env.example .env
npm install
npx expo start
```

### Tests, Typecheck & Lint (Mobile)
```bash
cd mobile
npm run typecheck
npm run lint
npm test
```

### Backend API
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

See [docs/ASSUMPTIONS.md](docs/ASSUMPTIONS.md) for architectural decisions, Expo Go vs. Dev Build matrix, and DPDP Act 2023 compliance details.
