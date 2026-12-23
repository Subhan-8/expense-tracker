# Expense Tracking & Budget Management System

Personal finance web application (single demo profile, **PKR**) with monthly budget tracking, spending analytics, deterministic package comparison, and AI-assisted trade-off explanation via Google Gemini.

> **Core Principle:** Python performs all numerical calculations using `Decimal`. Google Gemini only explains backend-computed results and never invents numbers or replaces the calculation engine.

## Tech Stack

- **Frontend:** React + TypeScript (Vite), Recharts, Vitest + React Testing Library
- **Backend:** Python 3.11 + FastAPI + Pydantic V2 + SQLAlchemy 2 + Alembic
- **Database:** PostgreSQL 16 (via Docker Compose)
- **AI:** Google Gemini (`google-genai`, async with timeout & graceful fallback)
- **Quality & CI:** Pytest, GitHub Actions (running against PostgreSQL)

## Windows PowerShell Setup & Run Instructions

### 1. Environment Configuration
```powershell
Copy-Item .env.example .env
```
Edit `.env` and set `GEMINI_API_KEY` if you want live AI explanations (leaving it blank tests graceful fallback).

### 2. Start Local PostgreSQL
```powershell
docker compose up -d
```
Verify PostgreSQL is healthy:
```powershell
docker compose ps
```

### 3. Backend Setup, Migrations & Seed
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
alembic upgrade head
python -m app.seed
```

Start the FastAPI server:
```powershell
uvicorn app.main:app --reload --port 8000
```

### 4. Frontend Setup & Run
Open a second PowerShell terminal in the project root:
```powershell
cd frontend
npm install
npm run dev
```
The frontend will be available at `http://localhost:5173` and the API at `http://localhost:8000` (Swagger docs at `http://localhost:8000/docs`).

### 5. Running Tests
Backend tests (in `backend/` with `.venv` activated):
```powershell
pytest -v
```
Frontend tests (in `frontend/`):
```powershell
npm test -- --run
```

## Git Workflow
- `main`: Stable production-ready code
- `develop`: Integration branch
- `feat/transactions`: Transaction CRUD, filtering, Alembic setup, and repeatable seed
- `feat/dashboard-budget`: Monthly summary, budget limits, and Dashboard UI
- `feat/scenario-ai`: Deterministic scenario & risk engine, comparison UI, and Gemini explanation
