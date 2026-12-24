# Expense Tracking & Budget Management System

Personal finance web application (single demo profile, **PKR**) with monthly budget tracking, spending analytics, deterministic package comparison, and AI-assisted trade-off explanation via Google Gemini.

> **Core Principle:** Python performs all numerical calculations using `Decimal`. Google Gemini only explains backend-computed results and never invents numbers or replaces the calculation engine.

## Tech Stack

- **Frontend:** React 18 + TypeScript (Vite), Tailwind CSS v4, Watermelon UI components (shadcn registry), Recharts, Lucide Icons, Vitest + React Testing Library
- **Backend:** Python 3.11 + FastAPI + Pydantic V2 + SQLAlchemy 2 + Alembic
- **Database:** PostgreSQL 16
- **AI:** Google Gemini (`google-genai`, async with 15s timeout & graceful fallback)
- **Production Stack:** Docker Compose (`postgres:16-alpine`, FastAPI, Nginx multi-stage SPA + `/api` reverse proxy)
- **Quality & CI:** Pytest, Vitest, GitHub Actions (running against PostgreSQL 16)

## Required Environment Variables

Copy `.env.example` to `.env` before running locally or with Docker:

```powershell
Copy-Item .env.example .env
```

| Variable | Purpose | Example |
| :--- | :--- | :--- |
| `POSTGRES_USER` | PostgreSQL username | `postgres` |
| `POSTGRES_PASSWORD` | PostgreSQL password | `postgres` |
| `POSTGRES_DB` | PostgreSQL database name | `expense_manager` |
| `DATABASE_URL` | SQLAlchemy connection URL (local dev; overridden inside `docker-compose.prod.yml` to `postgres:5432`) | `postgresql+psycopg://postgres:postgres@localhost:5433/expense_manager` |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins | `http://localhost,http://localhost:5173` |
| `GEMINI_API_KEY` | Google Gemini API key (leave empty to test graceful fallback) | `""` |
| `GEMINI_MODEL` | Gemini model ID | `gemini-3.5-flash-lite` |
| `VITE_API_BASE_URL` | Frontend API base URL for local dev (production Docker build uses `/api`) | `http://localhost:8000` |

## Production Docker Setup (Recommended)

Runs PostgreSQL 16 (private), FastAPI (private, port 8000), and Nginx (exposed on port 80, proxying `/api` to FastAPI):

```powershell
# 1. Create .env from .env.example (and optionally set GEMINI_API_KEY)
Copy-Item .env.example .env

# 2. Build and start the production stack
docker compose -f docker-compose.prod.yml up -d --build

# 3. Check container health
docker compose -f docker-compose.prod.yml ps

# 4. (Optional) Seed demo data idempotently
docker exec expense_manager_prod_backend python -m app.seed
```

Open `http://localhost` in your browser. Alembic migrations run automatically on backend startup before Uvicorn accepts requests, and PostgreSQL data persists in the named `postgres_data` volume across restarts.

To stop without deleting data:
```powershell
docker compose -f docker-compose.prod.yml down
```

## Local Development Setup (Windows PowerShell)

### 1. Start Local PostgreSQL
(`docker-compose.yml` maps host port `5433` to container `5432` to avoid conflicts with local Windows PostgreSQL installations.)
```powershell
docker compose up -d
docker compose ps
```

### 2. Backend Setup, Migrations & Seed
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
alembic upgrade head
python -m app.seed
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend Setup & Run
Open a second PowerShell terminal in the project root:
```powershell
cd frontend
npm install
npm run dev
```
Local dev frontend: `http://localhost:5173` · API & Swagger docs: `http://localhost:8000/docs`.

## Running Tests

Backend tests (in `backend/` with `.venv` activated):
```powershell
pytest -v
```

Frontend tests, type-check, and production build (in `frontend/`):
```powershell
npx vitest run
npx tsc --noEmit
npm run build
```

## Git Workflow
- `main`: Stable production-ready code
- `develop`: Integration branch
- `feat/transactions`: Transaction CRUD, filtering, Alembic setup, and repeatable seed
- `feat/dashboard-budget`: Monthly summary, budget limits, and Dashboard UI
- `feat/scenario-ai`: Deterministic scenario & risk engine, comparison UI, and Gemini explanation
- `feat/watermelon-ui-docker`: Watermelon UI redesign and production Docker Compose setup

## Known Limitations
- Single demo profile; the application has no login or per-user data.
- The Dashboard, Transactions filter and new-transaction date default to December 2026 (the seeded month).
- Package benefits and assumptions are user input; downsides come from the AI explanation only.
- Risk labels and the 10% buffer are assignment heuristics, not financial probabilities.
- AI explanation uses Google Gemini (the brief names OpenAI or Claude).
- No automated database backups.
