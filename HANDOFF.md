# HANDOFF.md

## Current Status
- **Current Branch:** `develop` (branched from `main`)
- **Completed:** Minimal repository bootstrap (`.gitignore`, `.env.example`, `docker-compose.yml`, `README.md`, `.github/workflows/ci.yml`, `HANDOFF.md`)
- **In Progress:** Ready to start `feat/transactions` after branch verification.

## Agreed Architecture & Adjustments
1. **Database & Migrations:** PostgreSQL 16 + SQLAlchemy 2 + Alembic migrations (`NUMERIC(12, 2)` / `Decimal` for all money values).
2. **CI:** GitHub Actions runs Pytest against a PostgreSQL 16 service container and runs frontend Vitest + build.
3. **Frontend Testing:** Vitest + React Testing Library for critical components and forms.
4. **Idempotent Seeding:** `python -m app.seed` must be repeatable without creating duplicate records.
5. **Standardized API Errors:** Consistent JSON error responses for validation (`400`/`422`) and not-found (`404`) errors.
6. **PowerShell Docs:** `README.md` documents exact Windows PowerShell commands.
7. **Git Discipline:** Minimal bootstrap on `main`/`develop`; all features implemented strictly on `feat/transactions`, `feat/dashboard-budget`, and `feat/scenario-ai` via PRs to `develop`, then final PR from `develop` to `main`.
8. **Assignment Fidelity:** Strict adherence to Page 3 formulas, risk rules (`High` -> `Medium` -> `Low`), validations (`S <= E`, `H in 1..12`, `amount > 0`), and Page 4 demo values (PKR).

## Next Steps
1. Create `feat/transactions` from `develop`.
2. Scaffold backend core (FastAPI app, config, standardized error handlers, SQLAlchemy, Alembic initial migration) + `/transactions` CRUD & filters + idempotent seed script + Pytest suite.
3. Scaffold frontend core (Vite + React + TypeScript + Vitest) + Transactions page & component tests.
4. Commit with Conventional Commits, push, open PR to `develop`, test, and merge.
