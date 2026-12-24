from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.errors import register_exception_handlers
from app.routers.budgets import router as budgets_router
from app.routers.scenarios import router as scenarios_router
from app.routers.summary import router as summary_router
from app.routers.transactions import router as transactions_router

app = FastAPI(
    title="Expense Tracking & Budget Management API",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_exception_handlers(app)
app.include_router(transactions_router)
app.include_router(budgets_router)
app.include_router(summary_router)
app.include_router(scenarios_router)


@app.get("/health", tags=["health"])
def health_check() -> dict[str, str]:
    """Simple health check endpoint."""
    return {"status": "ok"}
