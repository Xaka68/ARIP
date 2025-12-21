from fastapi import APIRouter, Depends
from typing import List

from app.schemas.ai_dto import RawTextExtractionRequest, RawTextExtractionResponse
from app.services.extraction_service import ExtractionService

router = APIRouter(
    prefix="/extract",
    tags=["extraction"],
)


@router.post("", response_model=RawTextExtractionResponse)
def extract_raw_text(
    payload: RawTextExtractionRequest,
    extraction_service: ExtractionService = Depends(ExtractionService),
) -> RawTextExtractionResponse:
    """
    Extract raw text from external module sources (PDFs, URLs, files).
    """

    raw_texts = [
        extraction_service.extract_text(module_ref)
        for module_ref in payload.external_modules
    ]

    return RawTextExtractionResponse(raw_texts=raw_texts)
