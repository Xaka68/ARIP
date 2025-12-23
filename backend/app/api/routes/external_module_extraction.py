from fastapi import APIRouter, Depends
from typing import List

from app.schemas.ai_dto import ExternalModulesExtractionRequest, ExternalModulesExtractionResponse
from app.services.extraction_service import ExtractionService

router = APIRouter(
    prefix="/extract",
    tags=["extraction"],
)


@router.post("", response_model=ExternalModulesExtractionResponse)
def extract_raw_text(
    payload: ExternalModulesExtractionRequest,
    extraction_service: ExtractionService = Depends(ExtractionService),
) -> ExternalModulesExtractionResponse:
    """
    Extract raw text from external module sources (PDFs, URLs, files).
    """

    raw_text_external_module = extraction_service.extract_text(payload.external_module_document)

    return ExternalModulesExtractionResponse(raw_text_external_module=raw_text_external_module)