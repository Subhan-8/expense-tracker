import asyncio
import json

from google import genai
from google.genai import types
from pydantic import ValidationError

from app.config import settings
from app.schemas import AIExplanationContent, ScenarioCompareResponse

SYSTEM_INSTRUCTION = (
    "You are a personal finance explanation assistant. "
    "Explain ONLY the backend-calculated PKR figures provided in the input. "
    "Do NOT perform new calculations, invent numbers, invent service features, "
    "override risk classifications, estimate probability of loss, guarantee savings, "
    "or recommend investments or which package to buy. "
    "Identify each package by its exact name."
)

AI_TIMEOUT_SECONDS = 15.0


def _build_sanitized_prompt(comparison: ScenarioCompareResponse) -> str:
    """Serialize only package assumptions and backend-computed metrics for Gemini."""
    sanitized_payload = {
        "currency": "PKR",
        "baseline": {
            "monthly_income": str(comparison.monthly_income),
            "monthly_expenses": str(comparison.monthly_expenses),
            "monthly_budget": (
                str(comparison.monthly_budget)
                if comparison.monthly_budget is not None
                else None
            ),
            "baseline_balance": str(comparison.baseline_balance),
            "horizon_months": comparison.horizon_months,
        },
        "packages": [
            {
                "name": item.name,
                "one_time_cost": str(item.one_time_cost),
                "monthly_cost": str(item.monthly_cost),
                "expected_monthly_savings": str(item.expected_monthly_savings),
                "benefits": item.benefits,
                "assumptions": item.assumptions,
                "total_package_cost": str(item.total_package_cost),
                "estimated_expense_reduction": str(item.estimated_expense_reduction),
                "net_cost_vs_baseline": str(item.net_cost_vs_baseline),
                "projected_first_month_balance": str(
                    item.projected_first_month_balance
                ),
                "projected_recurring_balance": str(item.projected_recurring_balance),
                "stress_first_month_balance": str(item.stress_first_month_balance),
                "stress_recurring_balance": str(item.stress_recurring_balance),
                "first_month_over_budget": item.first_month_over_budget,
                "recurring_over_budget": item.recurring_over_budget,
                "risk_level": item.risk_level,
            }
            for item in comparison.results
        ],
    }
    return (
        "Provide a concise structured comparison of these packages based strictly "
        "on the backend-calculated PKR results below:\n"
        + json.dumps(sanitized_payload, indent=2)
    )


async def explain_scenarios(
    comparison: ScenarioCompareResponse,
    timeout_seconds: float = AI_TIMEOUT_SECONDS,
) -> tuple[AIExplanationContent | None, str | None]:
    """Request structured JSON explanation from Google Gemini with graceful fallback."""
    api_key = settings.GEMINI_API_KEY.strip()
    if not api_key:
        return (
            None,
            "AI analysis is unavailable because GEMINI_API_KEY is not configured.",
        )

    prompt = _build_sanitized_prompt(comparison)

    try:
        client = genai.Client(api_key=api_key)
        response = await asyncio.wait_for(
            client.aio.models.generate_content(
                model=settings.GEMINI_MODEL,
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=SYSTEM_INSTRUCTION,
                    response_mime_type="application/json",
                    response_schema=AIExplanationContent,
                    temperature=0.2,
                ),
            ),
            timeout=timeout_seconds,
        )
        raw_text = getattr(response, "text", None)
        if not raw_text:
            return (
                None,
                "AI analysis is unavailable because Gemini returned an empty response.",
            )
        parsed = AIExplanationContent.model_validate_json(raw_text)
        return parsed, None
    except asyncio.TimeoutError:
        return (
            None,
            "AI analysis timed out. Deterministic comparison results are preserved.",
        )
    except (ValidationError, ValueError):
        return (
            None,
            "AI analysis returned an invalid format. Deterministic comparison results are preserved.",
        )
    except Exception:
        return (
            None,
            "AI analysis is temporarily unavailable. Deterministic comparison results are preserved.",
        )
