from datetime import date
from decimal import Decimal, ROUND_HALF_UP
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

TransactionType = Literal["income", "expense"]

MoneyAmount = Annotated[
    Decimal,
    Field(gt=0, max_digits=12, decimal_places=2, description="Amount in PKR (> 0)"),
]

NonNegativeMoney = Annotated[
    Decimal,
    Field(ge=0, max_digits=12, decimal_places=2, description="Amount in PKR (>= 0)"),
]


def _quantize_money(value: Decimal) -> Decimal:
    return value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def _strip_non_empty(value: str, field_name: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValueError(f"{field_name} cannot be blank.")
    return cleaned


class TransactionBase(BaseModel):
    """Shared fields and validation for transactions."""

    type: TransactionType
    amount: MoneyAmount
    category: str = Field(min_length=1, max_length=100)
    description: str = Field(min_length=1, max_length=500)
    transaction_date: date

    @field_validator("amount")
    @classmethod
    def validate_amount(cls, value: Decimal) -> Decimal:
        return _quantize_money(value)

    @field_validator("category")
    @classmethod
    def validate_category(cls, value: str) -> str:
        return _strip_non_empty(value, "category")

    @field_validator("description")
    @classmethod
    def validate_description(cls, value: str) -> str:
        return _strip_non_empty(value, "description")


class TransactionCreate(TransactionBase):
    """Payload to create a new transaction."""


class TransactionUpdate(BaseModel):
    """Payload to partially update an existing transaction."""

    type: TransactionType | None = None
    amount: MoneyAmount | None = None
    category: str | None = Field(default=None, min_length=1, max_length=100)
    description: str | None = Field(default=None, min_length=1, max_length=500)
    transaction_date: date | None = None

    @field_validator("amount")
    @classmethod
    def validate_amount(cls, value: Decimal | None) -> Decimal | None:
        return _quantize_money(value) if value is not None else None

    @field_validator("category")
    @classmethod
    def validate_category(cls, value: str | None) -> str | None:
        return _strip_non_empty(value, "category") if value is not None else None

    @field_validator("description")
    @classmethod
    def validate_description(cls, value: str | None) -> str | None:
        return _strip_non_empty(value, "description") if value is not None else None


class TransactionResponse(TransactionBase):
    """Serialized transaction returned by the API."""

    id: int
    model_config = ConfigDict(from_attributes=True)


class BudgetUpsert(BaseModel):
    """Payload to create or update a monthly expense limit."""

    expense_limit: NonNegativeMoney

    @field_validator("expense_limit")
    @classmethod
    def validate_expense_limit(cls, value: Decimal) -> Decimal:
        return _quantize_money(value)


class BudgetResponse(BaseModel):
    """Serialized monthly budget returned by the API."""

    id: int
    month: str
    expense_limit: Decimal
    model_config = ConfigDict(from_attributes=True)


class CategoryBreakdown(BaseModel):
    """Expense total for a single category."""

    category: str
    total: Decimal


class BudgetStatus(BaseModel):
    """Budget utilization status for a selected month."""

    is_configured: bool
    expense_limit: Decimal | None
    amount_spent: Decimal
    remaining_budget: Decimal | None
    is_exceeded: bool
    usage_percent: Decimal | None


class MonthlySummaryResponse(BaseModel):
    """Monthly financial summary, category breakdown, and budget status."""

    month: str
    monthly_income: Decimal
    monthly_expenses: Decimal
    net_balance: Decimal
    spending_by_category: list[CategoryBreakdown]
    budget_status: BudgetStatus
