
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Any

from app.detection.gemini_service import analyse_with_gemini

router = APIRouter(prefix="/ai", tags=["Gemini AI Analysis"])


class AIAnalysisRequest(BaseModel):
    scan_type: str = Field(min_length=1, max_length=30)
    content: str = Field(min_length=1, max_length=5000)
    detection_result: dict[str, Any]


@router.post("/analyse")
def analyse_scan(data: AIAnalysisRequest):
    try:
        analysis = analyse_with_gemini(
            scan_type=data.scan_type,
            content=data.content,
            detection_result=data.detection_result
        )

        return {
            "success": True,
            "ai_provider": "Google Gemini",
            "scan_type": data.scan_type,
            "ai_analysis": analysis
        }

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

    except Exception as error:
        print("FULL GEMINI ERROR:", repr(error))
        raise HTTPException(
            status_code=502,
            detail=str(error)
        )
