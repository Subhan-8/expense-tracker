import re

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.repositories import transactions as repo
from app.schemas import TransactionCreate, TransactionResponse, TransactionUpdate

router = APIRouter(prefix="/transactions", tags=["transactions"])

MONTH_PATTERN = re.compile(r"^\d{4}-(0[1-9]|1[0-2])$")


def _validate_month_filter(month: str | None) -> str | None:
    if month is None:
        return None
    cleaned = month.strip()
    if not MONTH_PATTERN.match(cleaned):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid month format. Expected YYYY-MM.",
        )
    return cleaned


def _validate_category_filter(category: str | None) -> str | None:
    if category is None:
        return None
    cleaned = category.strip()
    if not cleaned:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Category filter cannot be blank.",
        )
    return cleaned


@router.get("", response_model=list[TransactionResponse])
def list_transactions(
    month: str | None = Query(default=None, description="Filter by month (YYYY-MM)"),
    category: str | None = Query(default=None, description="Filter by category name"),
    db: Session = Depends(get_db),
) -> list[TransactionResponse]:
    """List transactions with optional month and category filters."""
    valid_month = _validate_month_filter(month)
    valid_category = _validate_category_filter(category)
    return repo.list_transactions(db, month=valid_month, category=valid_category)


@router.post("", response_model=TransactionResponse, status_code=status.HTTP_201_CREATED)
def create_transaction(
    payload: TransactionCreate,
    db: Session = Depends(get_db),
) -> TransactionResponse:
    """Create a new income or expense transaction."""
    return repo.create_transaction(db, payload)


@router.patch("/{transaction_id}", response_model=TransactionResponse)
def update_transaction(
    transaction_id: int,
    payload: TransactionUpdate,
    db: Session = Depends(get_db),
) -> TransactionResponse:
    """Update an existing transaction by ID."""
    tx = repo.get_transaction(db, transaction_id)
    if tx is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Transaction {transaction_id} not found.",
        )
    if not payload.model_dump(exclude_unset=True):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one field must be provided for update.",
        )
    return repo.update_transaction(db, tx, payload)


@router.delete("/{transaction_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_transaction(
    transaction_id: int,
    db: Session = Depends(get_db),
) -> Response:
    """Delete an existing transaction by ID."""
    tx = repo.get_transaction(db, transaction_id)
    if tx is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Transaction {transaction_id} not found.",
        )
    repo.delete_transaction(db, tx)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
