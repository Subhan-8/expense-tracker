from collections import defaultdict
from decimal import Decimal, ROUND_HALF_UP

from sqlalchemy.orm import Session

from app.repositories import budgets as budgets_repo
from app.repositories import transactions as transactions_repo
from app.schemas import BudgetStatus, CategoryBreakdown, MonthlySummaryResponse

ZERO = Decimal("0.00")
HUNDRED = Decimal("100.00")


def _q2(value: Decimal) -> Decimal:
    return value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def build_monthly_summary(db: Session, month: str) -> MonthlySummaryResponse:
    """Aggregate monthly income, expenses, category breakdown, and budget status."""
    txs = transactions_repo.list_transactions(db, month=month)

    monthly_income = ZERO
    monthly_expenses = ZERO
    category_totals: dict[str, Decimal] = defaultdict(lambda: ZERO)

    for tx in txs:
        amount = _q2(Decimal(tx.amount))
        if tx.type == "income":
            monthly_income += amount
        else:
            monthly_expenses += amount
            category_totals[tx.category] += amount

    monthly_income = _q2(monthly_income)
    monthly_expenses = _q2(monthly_expenses)
    net_balance = _q2(monthly_income - monthly_expenses)

    spending_by_category = [
        CategoryBreakdown(category=cat, total=_q2(total))
        for cat, total in sorted(
            category_totals.items(), key=lambda item: (-item[1], item[0].lower())
        )
    ]

    budget = budgets_repo.get_budget_by_month(db, month)
    if budget is None:
        budget_status = BudgetStatus(
            is_configured=False,
            expense_limit=None,
            amount_spent=monthly_expenses,
            remaining_budget=None,
            is_exceeded=False,
            usage_percent=None,
        )
    else:
        limit = _q2(Decimal(budget.expense_limit))
        remaining = _q2(limit - monthly_expenses)
        is_exceeded = monthly_expenses > limit
        if limit > ZERO:
            usage_percent = _q2((monthly_expenses / limit) * HUNDRED)
        else:
            usage_percent = HUNDRED if monthly_expenses > ZERO else ZERO

        budget_status = BudgetStatus(
            is_configured=True,
            expense_limit=limit,
            amount_spent=monthly_expenses,
            remaining_budget=remaining,
            is_exceeded=is_exceeded,
            usage_percent=usage_percent,
        )

    return MonthlySummaryResponse(
        month=month,
        monthly_income=monthly_income,
        monthly_expenses=monthly_expenses,
        net_balance=net_balance,
        spending_by_category=spending_by_category,
        budget_status=budget_status,
    )
