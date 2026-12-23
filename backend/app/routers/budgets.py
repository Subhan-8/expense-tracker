from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.repositories import budgets as repo
from app.schemas import BudgetResponse, BudgetUpsert
from app.validators import validate_month

router = APIRouter(prefix="/budgets", tags=["budgets"])


@router.put("/{month}", response_model=BudgetResponse)
def upsert_monthly_budget(
    month: str,
    payload: BudgetUpsert,
    db: Session = Depends(get_db),
) -> BudgetResponse:
    """Create or update the monthly expense limit for YYYY-MM."""
    valid_month = validate_month(month)
    return repo.upsert_budget(db, valid_month, payload.expense_limit)
