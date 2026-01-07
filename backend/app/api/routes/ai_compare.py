from app.services.tum_module_service import ModuleService
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.ai_dto import (Evaluation, ModuleCalculationSummary, ModuleComparisonRequest)
from app.services.ai_service import AIService
from app.services.exceptions import LLMLimitError
from app.api.deps import get_ai_service, get_module_service
from app.api.serializers.llm import build_reference_data

router = APIRouter(
    prefix="/ai/compare",
    tags=["ai"],
)


@router.post("", response_model=Evaluation)
def compare_modules(
    payload: ModuleComparisonRequest,
    module_service: ModuleService = Depends(get_module_service),
    ai_service: AIService = Depends(get_ai_service),
) -> Evaluation:
    """
    Extract structured module data using AI and compare it against
    a TUM reference module.
    """

    if not payload.external_modules:
        raise HTTPException(status_code=400, detail="No raw texts provided")

    tum_module = module_service.get_module(payload.tum_module_id)
    if not tum_module:
        raise HTTPException(status_code=404, detail="TUM module not found")

    try:
        extracted_modules = []
        cleaned_modules = []
        module_calculations = []
        for external_module in payload.external_modules:
            module = ai_service.extract_module_data(
                raw_text=external_module.raw_text,
                credit_system_translation=payload.credit_system_translation,
                grading_system_translation=payload.grading_system_translation,
                student_module_title=external_module.module_title,
                student_module_code=external_module.module_code,
                student_credits=external_module.student_credits,
                student_grade=external_module.student_grade,
            )
            extracted_modules.append(module)
            module_dict = module.model_dump() if hasattr(module, "model_dump") else module
            module_calculations.append(
                ModuleCalculationSummary(
                    module_id=module_dict.get("module_id"),
                    title_original=module_dict.get("title_original"),
                    credits_calculation=module_dict.get("credits_calculation"),
                    grade_calculation=module_dict.get("grade_calculation"),
                )
            )
            cleaned_module = dict(module_dict)
            cleaned_module.pop("credits_calculation", None)
            cleaned_module.pop("grade_calculation", None)
            cleaned_modules.append(cleaned_module)

        evaluation = ai_service.compare_module_data(
            extracted_data=cleaned_modules,
            reference_data=build_reference_data(tum_module),
        )
        evaluation.module_calculations = module_calculations

        return evaluation
    except LLMLimitError as exc:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=str(exc)
        ) from exc
