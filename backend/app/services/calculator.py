from decimal import Decimal, ROUND_HALF_UP

from app.schemas import (
    PackageComparisonResult,
    PackageInput,
    RiskLevel,
    ScenarioCompareRequest,
    ScenarioCompareResponse,
)

ZERO = Decimal("0.00")
BUFFER_RATIO = Decimal("0.10")


def _q2(value: Decimal) -> Decimal:
    return value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def classify_risk(
    monthly_income: Decimal,
    projected_first_month_balance: Decimal,
    projected_recurring_balance: Decimal,
    stress_first_month_balance: Decimal,
    stress_recurring_balance: Decimal,
) -> RiskLevel:
    """Classify affordability risk in strict order: HIGH -> MEDIUM -> LOW."""
    if projected_first_month_balance < ZERO or projected_recurring_balance < ZERO:
        return "HIGH"

    demo_buffer = monthly_income * BUFFER_RATIO
    min_projected_balance = min(
        projected_first_month_balance, projected_recurring_balance
    )
    if (
        stress_first_month_balance < ZERO
        or stress_recurring_balance < ZERO
        or min_projected_balance < demo_buffer
        or monthly_income == ZERO
    ):
        return "MEDIUM"

    return "LOW"


def calculate_package(
    monthly_income: Decimal,
    monthly_expenses: Decimal,
    monthly_budget: Decimal | None,
    horizon_months: int,
    pkg: PackageInput,
) -> PackageComparisonResult:
    """Run deterministic financial calculations for one package alternative."""
    horizon = Decimal(horizon_months)
    one_time = _q2(pkg.one_time_cost)
    monthly = _q2(pkg.monthly_cost)
    savings = _q2(pkg.expected_monthly_savings)

    baseline_balance = _q2(monthly_income - monthly_expenses)
    total_package_cost = _q2(one_time + (monthly * horizon))
    estimated_expense_reduction = _q2(savings * horizon)
    net_cost_vs_baseline = _q2(total_package_cost - estimated_expense_reduction)

    projected_recurring_balance = _q2(
        monthly_income - monthly_expenses - monthly + savings
    )
    projected_first_month_balance = _q2(
        monthly_income - monthly_expenses - monthly + savings - one_time
    )

    stress_recurring_balance = _q2(monthly_income - monthly_expenses - monthly)
    stress_first_month_balance = _q2(
        monthly_income - monthly_expenses - monthly - one_time
    )

    recurring_spending = _q2(monthly_expenses + monthly - savings)
    first_month_spending = _q2(monthly_expenses + monthly - savings + one_time)

    first_month_over_budget = False
    recurring_over_budget = False
    budget_warning: str | None = None

    if monthly_budget is not None:
        first_month_over_budget = first_month_spending > monthly_budget
        recurring_over_budget = recurring_spending > monthly_budget
        if first_month_over_budget and recurring_over_budget:
            budget_warning = (
                "Projected first-month and recurring spending both exceed the "
                f"PKR {monthly_budget:,.2f} monthly budget."
            )
        elif first_month_over_budget:
            budget_warning = (
                "Projected first-month spending exceeds the "
                f"PKR {monthly_budget:,.2f} monthly budget."
            )
        elif recurring_over_budget:
            budget_warning = (
                "Projected recurring spending exceeds the "
                f"PKR {monthly_budget:,.2f} monthly budget."
            )

    risk_level = classify_risk(
        monthly_income=monthly_income,
        projected_first_month_balance=projected_first_month_balance,
        projected_recurring_balance=projected_recurring_balance,
        stress_first_month_balance=stress_first_month_balance,
        stress_recurring_balance=stress_recurring_balance,
    )

    return PackageComparisonResult(
        name=pkg.name,
        one_time_cost=one_time,
        monthly_cost=monthly,
        expected_monthly_savings=savings,
        benefits=pkg.benefits,
        assumptions=pkg.assumptions,
        baseline_balance=baseline_balance,
        total_package_cost=total_package_cost,
        estimated_expense_reduction=estimated_expense_reduction,
        net_cost_vs_baseline=net_cost_vs_baseline,
        projected_recurring_balance=projected_recurring_balance,
        projected_first_month_balance=projected_first_month_balance,
        stress_first_month_balance=stress_first_month_balance,
        stress_recurring_balance=stress_recurring_balance,
        recurring_spending=recurring_spending,
        first_month_spending=first_month_spending,
        first_month_over_budget=first_month_over_budget,
        recurring_over_budget=recurring_over_budget,
        budget_warning=budget_warning,
        risk_level=risk_level,
    )


def compare_scenarios(payload: ScenarioCompareRequest) -> ScenarioCompareResponse:
    """Compute deterministic comparison results for 2-3 package alternatives."""
    income = _q2(payload.monthly_income)
    expenses = _q2(payload.monthly_expenses)
    budget = _q2(payload.monthly_budget) if payload.monthly_budget is not None else None
    baseline_balance = _q2(income - expenses)

    results = [
        calculate_package(
            monthly_income=income,
            monthly_expenses=expenses,
            monthly_budget=budget,
            horizon_months=payload.horizon_months,
            pkg=pkg,
        )
        for pkg in payload.packages
    ]

    return ScenarioCompareResponse(
        monthly_income=income,
        monthly_expenses=expenses,
        monthly_budget=budget,
        horizon_months=payload.horizon_months,
        baseline_balance=baseline_balance,
        results=results,
    )
