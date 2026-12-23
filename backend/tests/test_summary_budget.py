from decimal import Decimal

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.seed import seed_transactions


def test_monthly_summary_totals_and_category_breakdown(
    client: TestClient, db_session: Session
) -> None:
    seed_transactions(db_session)

    res = client.get("/summary?month=2026-12")
    assert res.status_code == 200
    data = res.json()

    assert data["month"] == "2026-12"
    assert Decimal(str(data["monthly_income"])) == Decimal("100000.00")
    assert Decimal(str(data["monthly_expenses"])) == Decimal("75000.00")
    assert Decimal(str(data["net_balance"])) == Decimal("25000.00")

    categories = {item["category"]: Decimal(str(item["total"])) for item in data["spending_by_category"]}
    assert categories == {
        "Housing": Decimal("32000.00"),
        "Groceries": Decimal("18000.00"),
        "Transport": Decimal("12000.00"),
        "Utilities": Decimal("8000.00"),
        "Dining": Decimal("5000.00"),
    }

    budget_status = data["budget_status"]
    assert budget_status["is_configured"] is False
    assert budget_status["expense_limit"] is None
    assert Decimal(str(budget_status["amount_spent"])) == Decimal("75000.00")
    assert budget_status["remaining_budget"] is None
    assert budget_status["is_exceeded"] is False


def test_budget_create_update_and_breach_detection(
    client: TestClient, db_session: Session
) -> None:
    seed_transactions(db_session)

    # Create budget: PKR 90,000 (within limit)
    put_res = client.put("/budgets/2026-12", json={"expense_limit": "90000.00"})
    assert put_res.status_code == 200
    assert put_res.json()["month"] == "2026-12"
    assert Decimal(str(put_res.json()["expense_limit"])) == Decimal("90000.00")

    summary_ok = client.get("/summary?month=2026-12").json()
    bs_ok = summary_ok["budget_status"]
    assert bs_ok["is_configured"] is True
    assert Decimal(str(bs_ok["expense_limit"])) == Decimal("90000.00")
    assert Decimal(str(bs_ok["amount_spent"])) == Decimal("75000.00")
    assert Decimal(str(bs_ok["remaining_budget"])) == Decimal("15000.00")
    assert bs_ok["is_exceeded"] is False
    assert Decimal(str(bs_ok["usage_percent"])) == Decimal("83.33")

    # Update budget: PKR 60,000 (exceeded)
    update_res = client.put("/budgets/2026-12", json={"expense_limit": "60000.00"})
    assert update_res.status_code == 200

    summary_exceeded = client.get("/summary?month=2026-12").json()
    bs_exceeded = summary_exceeded["budget_status"]
    assert Decimal(str(bs_exceeded["remaining_budget"])) == Decimal("-15000.00")
    assert bs_exceeded["is_exceeded"] is True
    assert Decimal(str(bs_exceeded["usage_percent"])) == Decimal("125.00")


def test_budget_zero_limit_allowed_and_negative_rejected(
    client: TestClient, db_session: Session
) -> None:
    # Zero budget with zero expenses avoids division by zero
    zero_empty_res = client.put("/budgets/2026-10", json={"expense_limit": "0"})
    assert zero_empty_res.status_code == 200
    empty_summary = client.get("/summary?month=2026-10").json()
    assert empty_summary["budget_status"]["is_exceeded"] is False
    assert Decimal(str(empty_summary["budget_status"]["usage_percent"])) == Decimal("0.00")

    seed_transactions(db_session)

    zero_res = client.put("/budgets/2026-12", json={"expense_limit": "0"})
    assert zero_res.status_code == 200
    summary = client.get("/summary?month=2026-12").json()
    assert summary["budget_status"]["is_exceeded"] is True
    assert Decimal(str(summary["budget_status"]["usage_percent"])) == Decimal("100.00")

    neg_res = client.put("/budgets/2026-12", json={"expense_limit": "-500"})
    assert neg_res.status_code == 422
    assert neg_res.json()["error"]["code"] == "VALIDATION_ERROR"


def test_invalid_month_rejected_on_budget_and_summary(client: TestClient) -> None:
    bad_budget = client.put("/budgets/2026-13", json={"expense_limit": "50000"})
    assert bad_budget.status_code == 400
    assert bad_budget.json()["error"]["code"] == "BAD_REQUEST"

    bad_summary = client.get("/summary?month=invalid")
    assert bad_summary.status_code == 400
    assert bad_summary.json()["error"]["code"] == "BAD_REQUEST"

    missing_summary = client.get("/summary")
    assert missing_summary.status_code == 422
    assert missing_summary.json()["error"]["code"] == "VALIDATION_ERROR"
