from fastapi import APIRouter

from app.schemas import (
    ScenarioCompareRequest,
    ScenarioCompareResponse,
    ScenarioExplainResponse,
)
from app.services.ai_explainer import explain_scenarios
from app.services.calculator import compare_scenarios

router = APIRouter(prefix="/scenarios", tags=["scenarios"])


@router.post("/compare", response_model=ScenarioCompareResponse)
def compare_package_scenarios(
    payload: ScenarioCompareRequest,
) -> ScenarioCompareResponse:
    """Compute deterministic financial comparison and risk levels for 2-3 packages."""
    return compare_scenarios(payload)


@router.post("/explain", response_model=ScenarioExplainResponse)
async def explain_package_scenarios(
    payload: ScenarioCompareRequest,
) -> ScenarioExplainResponse:
    """Recalculate deterministic metrics and request AI explanation from Gemini."""
    comparison = compare_scenarios(payload)
    ai_explanation, ai_error = await explain_scenarios(comparison)
    return ScenarioExplainResponse(
        comparison=comparison,
        ai_available=ai_explanation is not None,
        ai_error=ai_error,
        ai_explanation=ai_explanation,
    )
