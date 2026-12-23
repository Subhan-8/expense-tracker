from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas import MonthlySummaryResponse
from app.services.summary import build_monthly_summary
from app.validators import validate_month

router = APIRouter(prefix="/summary", tags=["summary"])


@router.get("", response_model=MonthlySummaryResponse)
def get_monthly_summary(
    month: str = Query(..., description="Target month in YYYY-MM format"),
    db: Session = Depends(get_db),
) -> MonthlySummaryResponse:
    """Return monthly income, expenses, net balance, category breakdown, and budget status."""
    valid_month = validate_month(month)
    return build_monthly_summary(db, valid_month)
