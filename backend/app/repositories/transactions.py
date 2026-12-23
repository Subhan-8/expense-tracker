from calendar import monthrange
from datetime import date

from sqlalchemy import Select, func, select
from sqlalchemy.orm import Session

from app.models import Transaction
from app.schemas import TransactionCreate, TransactionUpdate


def _month_bounds(month: str) -> tuple[date, date]:
    year_str, month_str = month.split("-")
    year = int(year_str)
    month_num = int(month_str)
    last_day = monthrange(year, month_num)[1]
    return date(year, month_num, 1), date(year, month_num, last_day)


def list_transactions(
    db: Session,
    month: str | None = None,
    category: str | None = None,
) -> list[Transaction]:
    """Return transactions filtered by optional YYYY-MM month and category."""
    stmt: Select[tuple[Transaction]] = select(Transaction)

    if month is not None:
        start_date, end_date = _month_bounds(month)
        stmt = stmt.where(
            Transaction.transaction_date >= start_date,
            Transaction.transaction_date <= end_date,
        )

    if category is not None:
        cleaned_category = category.strip().lower()
        if cleaned_category:
            stmt = stmt.where(func.lower(Transaction.category) == cleaned_category)

    stmt = stmt.order_by(Transaction.transaction_date.desc(), Transaction.id.desc())
    return list(db.scalars(stmt).all())


def get_transaction(db: Session, transaction_id: int) -> Transaction | None:
    """Fetch a single transaction by ID."""
    return db.get(Transaction, transaction_id)


def create_transaction(db: Session, data: TransactionCreate) -> Transaction:
    """Persist a new transaction."""
    tx = Transaction(
        type=data.type,
        amount=data.amount,
        category=data.category,
        description=data.description,
        transaction_date=data.transaction_date,
    )
    db.add(tx)
    db.commit()
    db.refresh(tx)
    return tx


def update_transaction(
    db: Session, tx: Transaction, data: TransactionUpdate
) -> Transaction:
    """Apply partial updates to an existing transaction."""
    updates = data.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(tx, field, value)
    db.add(tx)
    db.commit()
    db.refresh(tx)
    return tx


def delete_transaction(db: Session, tx: Transaction) -> None:
    """Delete an existing transaction."""
    db.delete(tx)
    db.commit()
