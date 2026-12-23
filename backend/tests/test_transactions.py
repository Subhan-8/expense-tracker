from decimal import Decimal

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.seed import DEMO_TRANSACTIONS, seed_transactions


def test_create_and_list_transactions(client: TestClient) -> None:
    payload = {
        "type": "expense",
        "amount": "2500.50",
        "category": "Groceries",
        "description": "Weekly groceries",
        "transaction_date": "2026-12-05",
    }
    create_res = client.post("/transactions", json=payload)
    assert create_res.status_code == 201
    created = create_res.json()
    assert created["id"] > 0
    assert created["type"] == "expense"
    assert Decimal(str(created["amount"])) == Decimal("2500.50")
    assert created["category"] == "Groceries"

    list_res = client.get("/transactions")
    assert list_res.status_code == 200
    items = list_res.json()
    assert len(items) == 1
    assert items[0]["id"] == created["id"]


def test_invalid_amount_rejected_with_standardized_error(client: TestClient) -> None:
    for bad_amount in ["0", "-100", "0.00"]:
        res = client.post(
            "/transactions",
            json={
                "type": "expense",
                "amount": bad_amount,
                "category": "Dining",
                "description": "Invalid amount test",
                "transaction_date": "2026-12-05",
            },
        )
        assert res.status_code == 422
        body = res.json()
        assert body["error"]["code"] == "VALIDATION_ERROR"
        assert "details" in body["error"]


def test_filter_transactions_by_month_and_category(client: TestClient) -> None:
    entries = [
        {
            "type": "income",
            "amount": "100000.00",
            "category": "Salary",
            "description": "Dec salary",
            "transaction_date": "2026-12-01",
        },
        {
            "type": "expense",
            "amount": "12000.00",
            "category": "Transport",
            "description": "Dec fuel",
            "transaction_date": "2026-12-10",
        },
        {
            "type": "expense",
            "amount": "9000.00",
            "category": "Transport",
            "description": "Nov fuel",
            "transaction_date": "2026-11-10",
        },
    ]
    for entry in entries:
        assert client.post("/transactions", json=entry).status_code == 201

    dec_res = client.get("/transactions?month=2026-12")
    assert dec_res.status_code == 200
    assert len(dec_res.json()) == 2

    dec_transport = client.get("/transactions?month=2026-12&category=transport")
    assert dec_transport.status_code == 200
    filtered = dec_transport.json()
    assert len(filtered) == 1
    assert filtered[0]["description"] == "Dec fuel"


def test_invalid_month_filter_returns_400(client: TestClient) -> None:
    res = client.get("/transactions?month=2026-13")
    assert res.status_code == 400
    body = res.json()
    assert body["error"]["code"] == "BAD_REQUEST"


def test_update_and_delete_transaction(client: TestClient) -> None:
    create_res = client.post(
        "/transactions",
        json={
            "type": "expense",
            "amount": "4500.00",
            "category": "Utilities",
            "description": "Internet bill",
            "transaction_date": "2026-12-12",
        },
    )
    tx_id = create_res.json()["id"]

    patch_res = client.patch(
        f"/transactions/{tx_id}",
        json={"amount": "5000.00", "description": "Updated internet bill"},
    )
    assert patch_res.status_code == 200
    updated = patch_res.json()
    assert Decimal(str(updated["amount"])) == Decimal("5000.00")
    assert updated["description"] == "Updated internet bill"

    delete_res = client.delete(f"/transactions/{tx_id}")
    assert delete_res.status_code == 204

    missing_patch = client.patch(f"/transactions/{tx_id}", json={"amount": "100.00"})
    assert missing_patch.status_code == 404
    assert missing_patch.json()["error"]["code"] == "NOT_FOUND"

    missing_delete = client.delete(f"/transactions/{tx_id}")
    assert missing_delete.status_code == 404


def test_seed_is_repeatable_without_duplicates(db_session: Session) -> None:
    first_inserted = seed_transactions(db_session)
    assert first_inserted == len(DEMO_TRANSACTIONS)

    second_inserted = seed_transactions(db_session)
    assert second_inserted == 0
