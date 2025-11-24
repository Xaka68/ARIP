from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.models import Module
from app.db.session import get_db
from app.schemas.llm_schema import CompareRequest, CompareResponse, ExtractRequest, ExtractResponse
from app.services.llm_service import AIService

router = APIRouter(prefix="/ai", tags=["ai"])
ai_service = AIService()


@router.post("/compare", response_model=CompareResponse)
def compare_courses(payload: CompareRequest, db: Session = Depends(get_db)) -> CompareResponse:
    module = db.get(Module, payload.target_module_id)
    if module is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Module not found.")

    return ai_service.compare_courses(
        course_documents=payload.course_documents,
        target_title=module.title,
        target_description=module.description,
        credits=module.credits,
    )


@router.post("/extract", response_model=ExtractResponse)
def extract_text(payload: ExtractRequest) -> ExtractResponse:
    try:
        return ai_service.extract_text(payload.file_base64, payload.mime_type)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

