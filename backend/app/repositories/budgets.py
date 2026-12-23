from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import MonthlyBudget


def get_budget_by_month(db: Session, month: str) -> MonthlyBudget | None:
    """Return the configured budget for a given YYYY-MM month, if any."""
    return db.scalar(select(MonthlyBudget).where(MonthlyBudget.month == month))


def upsert_budget(db: Session, month: str, expense_limit: Decimal) -> MonthlyBudget:
    """Create or update the expense limit for a given YYYY-MM month."""
    budget = get_budget_by_month(db, month)
    if budget is None:
        budget = MonthlyBudget(month=month, expense_limit=expense_limit)
    else:
        budget.expense_limit = expense_limit
    db.add(budget)
    db.commit()
    db.refresh(budget)
    return budget
