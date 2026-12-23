import asyncio
import json
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

from fastapi.testclient import TestClient

from app.config import settings
from tests.test_calculator import _demo_payload


def _valid_ai_json() -> str:
    return json.dumps(
        {
            "overview": "Basic preserves positive cashflow even without savings.",
            "packages": [
                {
                    "name": "Basic",
                    "advantages": ["Lowest total cost over 6 months"],
                    "downsides": ["Smallest estimated expense reduction"],
                    "risk_explanation": "LOW risk because both projected and stress balances stay above 10% of income.",
                },
                {
                    "name": "Premium",
                    "advantages": ["Additional service coverage"],
                    "downsides": ["First-month balance is -2,000.00 PKR"],
                    "risk_explanation": "HIGH risk due to negative first-month balance.",
                },
            ],
            "uncertainty": "Estimated monthly savings are user assumptions, not guaranteed.",
            "questions_to_verify": [
                "Can the one-time fee be deferred or split?",
            ],
        }
    )


def test_explain_returns_structured_ai_when_gemini_succeeds(
    client: TestClient, monkeypatch
) -> None:
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "test-fake-key")

    mock_generate = AsyncMock(return_value=SimpleNamespace(text=_valid_ai_json()))
    mock_client = MagicMock()
    mock_client.aio.models.generate_content = mock_generate

    with patch("app.services.ai_explainer.genai.Client", return_value=mock_client):
        res = client.post("/scenarios/explain", json=_demo_payload())

    assert res.status_code == 200
    body = res.json()
    assert body["ai_available"] is True
    assert body["ai_error"] is None
    assert body["ai_explanation"]["overview"].startswith("Basic preserves")
    assert len(body["comparison"]["results"]) == 3

    # Verify prompt does not leak API key or personal identifiers
    call_kwargs = mock_generate.call_args.kwargs
    assert "test-fake-key" not in call_kwargs["contents"]


def test_explain_graceful_fallback_when_api_key_missing(
    client: TestClient, monkeypatch
) -> None:
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "")

    res = client.post("/scenarios/explain", json=_demo_payload())
    assert res.status_code == 200
    body = res.json()
    assert body["ai_available"] is False
    assert body["ai_explanation"] is None
    assert "GEMINI_API_KEY" in body["ai_error"]
    assert len(body["comparison"]["results"]) == 3


def test_explain_graceful_fallback_on_timeout_and_invalid_json(
    client: TestClient, monkeypatch
) -> None:
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "test-fake-key")

    mock_client = MagicMock()
    mock_client.aio.models.generate_content = AsyncMock(
        side_effect=asyncio.TimeoutError()
    )

    with patch("app.services.ai_explainer.genai.Client", return_value=mock_client):
        timeout_res = client.post("/scenarios/explain", json=_demo_payload())

    assert timeout_res.status_code == 200
    timeout_body = timeout_res.json()
    assert timeout_body["ai_available"] is False
    assert "timed out" in timeout_body["ai_error"].lower()
    assert len(timeout_body["comparison"]["results"]) == 3

    mock_client.aio.models.generate_content = AsyncMock(
        return_value=SimpleNamespace(text="not-valid-json")
    )
    with patch("app.services.ai_explainer.genai.Client", return_value=mock_client):
        invalid_res = client.post("/scenarios/explain", json=_demo_payload())

    assert invalid_res.status_code == 200
    invalid_body = invalid_res.json()
    assert invalid_body["ai_available"] is False
    assert invalid_body["ai_explanation"] is None
    assert len(invalid_body["comparison"]["results"]) == 3
