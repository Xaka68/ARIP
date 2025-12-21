from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.ai_dto import Evaluation, ModuleComparisonRequest
from app.services.ai_service import AIService
from app.services.tum_module_service import TUMModuleService

router = APIRouter(
    prefix="/ai/compare",
    tags=["ai"],
)


@router.post("", response_model=Evaluation)
def compare_modules(
    payload: ModuleComparisonRequest,
    session: Session = Depends(get_db),
    tum_module_service: TUMModuleService = Depends(TUMModuleService),
    ai_service: AIService = Depends(AIService),
) -> Evaluation:
    """
    Compare applicant modules against a TUM reference module.
    """

    tum_module = tum_module_service.get_module(session, payload.tum_module_id)
    if not tum_module:
        raise HTTPException(
            status_code=404,
            detail="TUM module not found",
        )

    return ai_service.compare_module_data(
        extracted_data=payload.applicant_modules,
        reference_data=tum_module,
    )
