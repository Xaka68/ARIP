from fastapi import APIRouter, Depends
from typing import List

from app.schemas.ai_dto import ModuleData, ModuleExtractionRequest
from app.services.ai_service import AIService
from app.services.extraction_service import ExtractionService

router = APIRouter(
    prefix="/ai/extract",
    tags=["ai"],
)


@router.post("", response_model=List[ModuleData])
def extract_modules(
    payload: ModuleExtractionRequest,
    extraction_service: ExtractionService = Depends(ExtractionService),
    ai_service: AIService = Depends(AIService),
) -> List[ModuleData]:
    """
    Extract structured module data from external course descriptions.
    """

    raw_texts = [
        extraction_service.extract_text(module_ref)
        for module_ref in payload.external_modules
    ]

    return [
        ai_service.extract_module_data(raw_text)
        for raw_text in raw_texts
    ]
