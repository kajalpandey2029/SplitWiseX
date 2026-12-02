# SplitWiseX — Smart Expense & Split-Bill Tracker

SplitWiseX is a full-stack fintech SaaS web application for personal expense tracking, group bill splitting, receipt OCR scanning, greedy debt simplification, settlement management, analytics, and CSV/PDF reporting.

## Features

- **Authentication & Security**: JWT bearer auth, Argon2 password hashing, protected routes, password visibility toggle, forgot/reset password endpoints, and strict group-membership authorization.
- **Personal & Group Dashboard**: Live KPIs (monthly spend, total paid, owed to you, you owe, net balance), Recharts spending trends & category breakdowns, recent transactions, active groups, and pending settlements.
- **Groups & Invitations**: Create/edit/delete groups across 7 categories (`Trip`, `Roommates`, `Hostel`, `Family`, `Friends`, `Event`, `Other`), add/remove members, and join via 8-character invite codes.
- **5-Mode Bill-Splitting Engine**:
  - **Equal**: Exact cent-level remainder distribution.
  - **Custom Amounts**: Validated against total expense.
  - **Percentage**: Validated to 100%.
  - **Share-Based**: Weighted shares (e.g. 2:1:3) with exact rounding.
  - **Item-Based**: Assign individual line items (with quantity, tax, discount) to specific participants.
- **Intelligent Debt Simplification**: Calculates `Net Balance = Total Paid - Total Share + Completed Settlements` and uses a greedy creditor-debtor matching algorithm to reduce circular transactions. *(Note: Greedy matching significantly reduces transaction count compared to pairwise settling, though it does not guarantee a globally minimum transaction count for all arbitrary graph topologies.)*
- **Settlement Management**: Record repayments (`Cash`, `UPI`, `Bank Transfer`, `Other`), confirm or cancel pending settlements, and track full settlement history. *(Records settlements in-app; does not initiate real bank transfers.)*
- **Receipt Scanner & OCR**: Upload JPEG/PNG/WEBP/PDF receipts, preprocess with OpenCV + Pillow, extract text with Tesseract OCR (and optional LLM refinement when `LLM_API_KEY` is set), review/edit extracted fields, and create an expense. Gracefully falls back to manual entry when Tesseract binary is unavailable.
- **Analytics & Reports**: Monthly/weekly spending trends, personal vs. shared breakdown, category & group analytics, and downloadable CSV & PDF reports.
- **Notifications & Settings**: Database-backed activity notifications, light/dark/system theme persistence, date format, and currency display preferences (`INR` default; display currency does not FX-convert historical records).

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, React Hook Form, Zod, Recharts, Lucide React, Framer Motion
- **Backend**: Python 3.13, FastAPI, SQLAlchemy 2.x, Alembic, Pydantic v2, Argon2 (`argon2-cffi`), PyJWT, OpenCV, Pillow, pytesseract, ReportLab
- **Database**: PostgreSQL (via Docker Compose / `DATABASE_URL`) or SQLite for local development
- **Testing**: Pytest (backend), Vitest + React Testing Library (frontend)

## Project Structure

```text
SPLITWISEX/
├── backend/
│   ├── alembic/              # Database migrations
│   ├── app/
│   │   ├── api/routes/       # REST endpoints (auth, users, groups, expenses, settlements, receipts, analytics, reports, notifications)
│   │   ├── core/             # Config, JWT & Argon2 security, logging
│   │   ├── db/               # SQLAlchemy engine & session
│   │   ├── models/           # ORM models
│   │   ├── schemas/          # Pydantic request/response schemas
│   │   └── services/         # Splitting engine, debt simplification, OCR, analytics, exports, notifications
│   ├── tests/                # Pytest suite
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/              # Typed fetch client & endpoint wrappers
│   │   ├── components/       # UI primitives, layout, charts, modals
│   │   ├── contexts/         # Auth, Theme, Toast contexts
│   │   ├── pages/            # All application pages
│   │   ├── types/            # TypeScript interfaces
│   │   └── utils/            # Currency/date formatting & split preview calculator
│   ├── Dockerfile
│   └── package.json
├── .env.example
└── docker-compose.yml
```

## Running Locally

### 1. Environment Setup

Copy `.env.example` to `.env` if you want custom settings (by default, the backend uses local SQLite `splitwisex.db` out of the box).

### 2. Backend (Windows PowerShell)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```

### 2b. Backend (Linux / macOS)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

Swagger API documentation is available at `http://localhost:8000/docs`.

### 3. Frontend

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## Running Tests

### Backend (Pytest)

```powershell
$env:PYTHONPATH="backend"
backend\.venv\Scripts\pytest.exe backend\tests -v
```

### Frontend (Vitest + Production Build)

```powershell
npm --prefix frontend test
npm --prefix frontend run build
```

## Docker Deployment

```bash
docker compose up --build -d
```

This starts PostgreSQL (`5432`), FastAPI (`8000`), and the Nginx-served React frontend (`3000`).
