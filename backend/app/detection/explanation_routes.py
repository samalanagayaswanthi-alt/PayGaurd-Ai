
from fastapi import APIRouter
from pydantic import BaseModel, Field
from typing import Any

from app.detection.explanation import generate_explanation

router = APIRouter(
    prefix="/explain",
    tags=["Fraud Explanation"]
)


class ExplanationRequest(BaseModel):
    risk_score: int = Field(ge=0, le=100)
    risk_level: str
    reasons: list[str] = []
    detected_patterns: list[str] = []
    recommendation: str = ""
    scan_type: str = "unknown"


@router.post("/")
def explain_scan(data: ExplanationRequest):

    scan_data = data.model_dump()

    result = generate_explanation(scan_data)

    result["scan_type"] = data.scan_type

    return result
