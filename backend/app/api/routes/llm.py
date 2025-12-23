from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps import get_ai_service, get_extraction_service, get_module_service
from app.schemas.llm_dto import (
    CompareRequest,
    CompareResponse,
    ExtractRequest,
    ExtractResponse,
)
from app.services.ai_service import AIService
from app.services.extraction_service import ExtractionService
from app.services.tum_module_service import ModuleService

router = APIRouter(prefix="/ai", tags=["ai"])


def _build_reference_data(module) -> dict:
    return {
        "module_id": module.module_id,
        "title_en": module.title_en,
        "title_de": module.title_de,
        "credits": float(module.credits) if module.credits is not None else None,
        "total_hours": module.total_hours,
        "level": module.level,
        "module_area": module.module_area,
        "description_of_examination_method": module.description_of_examination_method,
        "prerequisites": module.prerequisites,
        "content": module.content,
        "intended_learning_outcomes": module.intended_learning_outcomes,
        "teaching_and_learning_methods": module.teaching_and_learning_methods,
        "media": module.media,
        "reading_list": module.reading_list,
        "courses": module.courses,
        "professor_name": module.professor_name,
    }


def _format_analysis_text(evaluation) -> str:
    gap = evaluation.gap_analysis
    workload = evaluation.workload_comparison
    covered = "; ".join(gap.covered) if gap.covered else "-"
    partial = "; ".join(gap.partially_covered) if gap.partially_covered else "-"
    missing = "; ".join(gap.not_covered) if gap.not_covered else "-"

    return (
        f"Recommendation: {evaluation.recommendation}\n"
        f"Reasoning: {evaluation.reasoning}\n"
        f"Workload: {workload.status} - {workload.details}\n"
        f"Covered: {covered}\n"
        f"Partially Covered: {partial}\n"
        f"Not Covered: {missing}"
    )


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
        extracted_modules, _build_reference_data(module)
    )

    return CompareResponse(
        analysis=_format_analysis_text(evaluation),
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
