from datetime import date
from decimal import Decimal, ROUND_HALF_UP
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

TransactionType = Literal["income", "expense"]
RiskLevel = Literal["LOW", "MEDIUM", "HIGH"]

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


class PackageInput(BaseModel):
    """User-entered alternative package for scenario comparison."""

    name: str = Field(min_length=1, max_length=100)
    one_time_cost: NonNegativeMoney
    monthly_cost: NonNegativeMoney
    expected_monthly_savings: NonNegativeMoney
    benefits: str = Field(default="", max_length=500)
    assumptions: str = Field(default="", max_length=500)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        return _strip_non_empty(value, "name")

    @field_validator("one_time_cost", "monthly_cost", "expected_monthly_savings")
    @classmethod
    def quantize_package_money(cls, value: Decimal) -> Decimal:
        return _quantize_money(value)

    @field_validator("benefits", "assumptions")
    @classmethod
    def strip_optional_text(cls, value: str) -> str:
        return value.strip()


class ScenarioCompareRequest(BaseModel):
    """Baseline monthly inputs and 2-3 package alternatives."""

    monthly_income: NonNegativeMoney
    monthly_expenses: NonNegativeMoney
    monthly_budget: NonNegativeMoney | None = None
    horizon_months: int = Field(ge=1, le=12)
    packages: list[PackageInput] = Field(min_length=2, max_length=3)

    @field_validator("monthly_income", "monthly_expenses")
    @classmethod
    def quantize_baseline(cls, value: Decimal) -> Decimal:
        return _quantize_money(value)

    @field_validator("monthly_budget")
    @classmethod
    def quantize_budget(cls, value: Decimal | None) -> Decimal | None:
        return _quantize_money(value) if value is not None else None

    @model_validator(mode="after")
    def validate_packages(self) -> "ScenarioCompareRequest":
        seen_names: set[str] = set()
        for pkg in self.packages:
            key = pkg.name.lower()
            if key in seen_names:
                raise ValueError(f"Duplicate package name: '{pkg.name}'.")
            seen_names.add(key)

            if pkg.expected_monthly_savings > self.monthly_expenses:
                raise ValueError(
                    f"Expected monthly savings for '{pkg.name}' cannot exceed "
                    "existing monthly expenses."
                )
        return self


class PackageComparisonResult(BaseModel):
    """Deterministic calculation output for a single package."""

    name: str
    one_time_cost: Decimal
    monthly_cost: Decimal
    expected_monthly_savings: Decimal
    benefits: str
    assumptions: str
    baseline_balance: Decimal
    total_package_cost: Decimal
    estimated_expense_reduction: Decimal
    net_cost_vs_baseline: Decimal
    projected_recurring_balance: Decimal
    projected_first_month_balance: Decimal
    stress_first_month_balance: Decimal
    stress_recurring_balance: Decimal
    recurring_spending: Decimal
    first_month_spending: Decimal
    first_month_over_budget: bool
    recurring_over_budget: bool
    budget_warning: str | None
    risk_level: RiskLevel


class ScenarioCompareResponse(BaseModel):
    """Deterministic comparison results for all submitted packages."""

    monthly_income: Decimal
    monthly_expenses: Decimal
    monthly_budget: Decimal | None
    horizon_months: int
    baseline_balance: Decimal
    results: list[PackageComparisonResult]


class AIPackageAnalysis(BaseModel):
    """Structured AI trade-off analysis for a single package."""

    name: str
    advantages: list[str]
    downsides: list[str]
    risk_explanation: str


class AIExplanationContent(BaseModel):
    """Structured JSON output returned by Google Gemini."""

    overview: str
    packages: list[AIPackageAnalysis]
    uncertainty: str
    questions_to_verify: list[str]


class ScenarioExplainResponse(BaseModel):
    """Combined deterministic comparison and optional AI explanation."""

    comparison: ScenarioCompareResponse
    ai_available: bool
    ai_error: str | None = None
    ai_explanation: AIExplanationContent | None = None
