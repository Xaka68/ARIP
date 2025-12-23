from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps import get_ai_service, get_extraction_service, get_module_service
from app.api.schemas.llm_dto import (
    CompareRequest,
    CompareResponse,
    ExtractRequest,
    ExtractResponse,
)
from app.api.serializers.llm import build_reference_data, format_analysis_text
from app.services.ai_service import AIService
from app.services.extraction_service import ExtractionService
from app.services.tum_module_service import ModuleService

router = APIRouter(prefix="/ai", tags=["ai"])


@router.post("/compare", response_model=CompareResponse)
def compare_courses(
    payload: CompareRequest,
    module_service: ModuleService = Depends(get_module_service),
    ai_service: AIService = Depends(get_ai_service),
) -> CompareResponse:
    module = module_service.get_module(payload.targetModuleId)
    if module is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Module not found.")

    extracted_modules = [
        ai_service.extract_module_data(text) for text in payload.courseDocuments
    ]
    evaluation = ai_service.compare_module_data(
        extracted_modules, build_reference_data(module)
    )

    return CompareResponse(
        analysis=format_analysis_text(evaluation),
        similarityScore=evaluation.match_probability,
    )


@router.post("/extract", response_model=ExtractResponse)
def extract_text(
    payload: ExtractRequest,
    extraction_service: ExtractionService = Depends(get_extraction_service),
) -> ExtractResponse:
    try:
        text = extraction_service.extract_text_stub(
            payload.fileBase64, payload.mimeType
        )
        return ExtractResponse(text=text)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
