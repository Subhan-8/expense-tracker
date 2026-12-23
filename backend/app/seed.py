from datetime import date
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models import Transaction

DEMO_TRANSACTIONS: list[dict] = [
    # December 2026 demo baseline: Income = PKR 100,000, Expenses = PKR 75,000
    {
        "type": "income",
        "amount": Decimal("100000.00"),
        "category": "Salary",
        "description": "Monthly software engineering salary",
        "transaction_date": date(2026, 12, 1),
    },
    {
        "type": "expense",
        "amount": Decimal("32000.00"),
        "category": "Housing",
        "description": "Monthly apartment rent",
        "transaction_date": date(2026, 12, 3),
    },
    {
        "type": "expense",
        "amount": Decimal("18000.00"),
        "category": "Groceries",
        "description": "Monthly household groceries",
        "transaction_date": date(2026, 12, 6),
    },
    {
        "type": "expense",
        "amount": Decimal("12000.00"),
        "category": "Transport",
        "description": "Fuel and daily commute",
        "transaction_date": date(2026, 12, 10),
    },
    {
        "type": "expense",
        "amount": Decimal("8000.00"),
        "category": "Utilities",
        "description": "Electricity, gas, and fiber internet",
        "transaction_date": date(2026, 12, 14),
    },
    {
        "type": "expense",
        "amount": Decimal("5000.00"),
        "category": "Dining",
        "description": "Weekend family dinner",
        "transaction_date": date(2026, 12, 18),
    },
    # November 2026 sample transactions for month filtering
    {
        "type": "income",
        "amount": Decimal("95000.00"),
        "category": "Salary",
        "description": "November salary",
        "transaction_date": date(2026, 11, 1),
    },
    {
        "type": "expense",
        "amount": Decimal("32000.00"),
        "category": "Housing",
        "description": "November apartment rent",
        "transaction_date": date(2026, 11, 3),
    },
    {
        "type": "expense",
        "amount": Decimal("15000.00"),
        "category": "Groceries",
        "description": "November groceries",
        "transaction_date": date(2026, 11, 8),
    },
]


def seed_transactions(db: Session) -> int:
    """Idempotently insert demo transactions. Returns number of newly inserted rows."""
    inserted = 0
    for item in DEMO_TRANSACTIONS:
        exists = db.scalar(
            select(Transaction.id).where(
                Transaction.type == item["type"],
                Transaction.amount == item["amount"],
                Transaction.category == item["category"],
                Transaction.description == item["description"],
                Transaction.transaction_date == item["transaction_date"],
            )
        )
        if exists is None:
            db.add(Transaction(**item))
            inserted += 1

    if inserted > 0:
        db.commit()
    return inserted


def main() -> None:
    db = SessionLocal()
    try:
        count = seed_transactions(db)
        print(f"Seed complete: {count} new transaction(s) inserted.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
