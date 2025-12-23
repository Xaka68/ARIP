from app.services.tum_module_service import ModuleService
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.ai_dto import Evaluation, ModuleComparisonRequest
from app.services.ai_service import AIService
from app.api.deps import get_ai_service, get_module_service
from app.api.serializers.llm import build_reference_data

router = APIRouter(
    prefix="/ai/compare",
    tags=["ai"],
)


@router.post("", response_model=Evaluation)
def compare_modules(
    payload: ModuleComparisonRequest,
    session: Session = Depends(get_db),
    module_service: ModuleService = Depends(get_module_service),
    ai_service: AIService = Depends(get_ai_service),
) -> Evaluation:
    """
    Extract structured module data using AI and compare it against
    a TUM reference module.
    """

    if not payload.raw_text_external_modules:
        raise HTTPException(status_code=400, detail="No raw texts provided")

    tum_module = module_service.get_module(session, payload.tum_module_id)
    if not tum_module:
        raise HTTPException(status_code=404, detail="TUM module not found")

    extracted_modules = [
        ai_service.extract_module_data(raw_text_external_module)
        for raw_text_external_module in payload.raw_text_external_modules
    ]

    return ai_service.compare_module_data(
        extracted_data=extracted_modules,
        reference_data=build_reference_data(tum_module),
    )
