from decimal import Decimal

from fastapi.testclient import TestClient


def _demo_payload() -> dict:
    return {
        "monthly_income": "100000.00",
        "monthly_expenses": "75000.00",
        "monthly_budget": "90000.00",
        "horizon_months": 6,
        "packages": [
            {
                "name": "Basic",
                "one_time_cost": "5000.00",
                "monthly_cost": "8000.00",
                "expected_monthly_savings": "2000.00",
                "benefits": "Standard access",
                "assumptions": "Assumes 2,000 PKR monthly savings",
            },
            {
                "name": "Premium",
                "one_time_cost": "20000.00",
                "monthly_cost": "12000.00",
                "expected_monthly_savings": "5000.00",
                "benefits": "Additional service coverage",
                "assumptions": "Assumes 5,000 PKR monthly savings",
            },
            {
                "name": "Flexible",
                "one_time_cost": "15000.00",
                "monthly_cost": "12000.00",
                "expected_monthly_savings": "8000.00",
                "benefits": "Flexible usage",
                "assumptions": "Assumes 8,000 PKR monthly savings",
            },
        ],
    }


def test_page_4_demo_scenario_exact_results(client: TestClient) -> None:
    res = client.post("/scenarios/compare", json=_demo_payload())
    assert res.status_code == 200
    data = res.json()

    assert Decimal(str(data["baseline_balance"])) == Decimal("25000.00")
    by_name = {item["name"]: item for item in data["results"]}

    basic = by_name["Basic"]
    assert Decimal(str(basic["total_package_cost"])) == Decimal("53000.00")
    assert Decimal(str(basic["estimated_expense_reduction"])) == Decimal("12000.00")
    assert Decimal(str(basic["net_cost_vs_baseline"])) == Decimal("41000.00")
    assert Decimal(str(basic["projected_first_month_balance"])) == Decimal("14000.00")
    assert Decimal(str(basic["projected_recurring_balance"])) == Decimal("19000.00")
    assert Decimal(str(basic["stress_first_month_balance"])) == Decimal("12000.00")
    assert Decimal(str(basic["stress_recurring_balance"])) == Decimal("17000.00")
    assert basic["first_month_over_budget"] is False
    assert basic["recurring_over_budget"] is False
    assert basic["budget_warning"] is None
    assert basic["risk_level"] == "LOW"

    premium = by_name["Premium"]
    assert Decimal(str(premium["total_package_cost"])) == Decimal("92000.00")
    assert Decimal(str(premium["estimated_expense_reduction"])) == Decimal("30000.00")
    assert Decimal(str(premium["net_cost_vs_baseline"])) == Decimal("62000.00")
    assert Decimal(str(premium["projected_first_month_balance"])) == Decimal("-2000.00")
    assert Decimal(str(premium["projected_recurring_balance"])) == Decimal("18000.00")
    assert Decimal(str(premium["stress_first_month_balance"])) == Decimal("-7000.00")
    assert Decimal(str(premium["stress_recurring_balance"])) == Decimal("13000.00")
    assert premium["first_month_over_budget"] is True
    assert premium["budget_warning"] is not None
    assert premium["risk_level"] == "HIGH"

    flexible = by_name["Flexible"]
    assert Decimal(str(flexible["total_package_cost"])) == Decimal("87000.00")
    assert Decimal(str(flexible["estimated_expense_reduction"])) == Decimal("48000.00")
    assert Decimal(str(flexible["net_cost_vs_baseline"])) == Decimal("39000.00")
    assert Decimal(str(flexible["projected_first_month_balance"])) == Decimal("6000.00")
    assert Decimal(str(flexible["projected_recurring_balance"])) == Decimal("21000.00")
    assert Decimal(str(flexible["stress_first_month_balance"])) == Decimal("-2000.00")
    assert Decimal(str(flexible["stress_recurring_balance"])) == Decimal("13000.00")
    assert flexible["first_month_over_budget"] is True
    assert flexible["budget_warning"] is not None
    assert flexible["risk_level"] == "MEDIUM"


def test_zero_income_classified_medium_when_non_negative(client: TestClient) -> None:
    res = client.post(
        "/scenarios/compare",
        json={
            "monthly_income": "0",
            "monthly_expenses": "0",
            "horizon_months": 1,
            "packages": [
                {
                    "name": "Zero Plan A",
                    "one_time_cost": "0",
                    "monthly_cost": "0",
                    "expected_monthly_savings": "0",
                },
                {
                    "name": "Zero Plan B",
                    "one_time_cost": "0",
                    "monthly_cost": "0",
                    "expected_monthly_savings": "0",
                },
            ],
        },
    )
    assert res.status_code == 200
    for item in res.json()["results"]:
        assert item["risk_level"] == "MEDIUM"
        assert Decimal(str(item["total_package_cost"])) == Decimal("0.00")


def test_min_and_max_horizon_and_ten_percent_buffer_rule(client: TestClient) -> None:
    # Income 100,000 -> 10% buffer is 10,000.
    # Package with projected balance 9,000 (< 10,000) and positive stress -> MEDIUM
    for horizon in (1, 12):
        res = client.post(
            "/scenarios/compare",
            json={
                "monthly_income": "100000",
                "monthly_expenses": "80000",
                "horizon_months": horizon,
                "packages": [
                    {
                        "name": "Tight Buffer",
                        "one_time_cost": "0",
                        "monthly_cost": "11000",
                        "expected_monthly_savings": "0",
                    },
                    {
                        "name": "Safe Buffer",
                        "one_time_cost": "0",
                        "monthly_cost": "5000",
                        "expected_monthly_savings": "0",
                    },
                ],
            },
        )
        assert res.status_code == 200
        by_name = {item["name"]: item for item in res.json()["results"]}
        assert by_name["Tight Buffer"]["risk_level"] == "MEDIUM"
        assert by_name["Safe Buffer"]["risk_level"] == "LOW"


def test_invalid_scenario_inputs_rejected(client: TestClient) -> None:
    # Savings > expenses
    bad_savings = _demo_payload()
    bad_savings["packages"][0]["expected_monthly_savings"] = "80000.00"
    res_savings = client.post("/scenarios/compare", json=bad_savings)
    assert res_savings.status_code == 422
    assert res_savings.json()["error"]["code"] == "VALIDATION_ERROR"

    # Horizon out of range
    for bad_h in (0, 13):
        bad_horizon = _demo_payload()
        bad_horizon["horizon_months"] = bad_h
        assert client.post("/scenarios/compare", json=bad_horizon).status_code == 422

    # Too few / too many packages
    too_few = _demo_payload()
    too_few["packages"] = too_few["packages"][:1]
    assert client.post("/scenarios/compare", json=too_few).status_code == 422

    too_many = _demo_payload()
    too_many["packages"].append(
        {
            "name": "Extra",
            "one_time_cost": "0",
            "monthly_cost": "1000",
            "expected_monthly_savings": "0",
        }
    )
    assert client.post("/scenarios/compare", json=too_many).status_code == 422

    # Negative cost
    neg_cost = _demo_payload()
    neg_cost["packages"][0]["monthly_cost"] = "-100"
    assert client.post("/scenarios/compare", json=neg_cost).status_code == 422
