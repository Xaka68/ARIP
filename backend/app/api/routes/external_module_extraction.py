from fastapi import APIRouter, Depends, HTTPException, status

from app.schemas.ai_dto import ExternalModulesExtractionRequest, ExternalModulesExtractionResponse
from app.services.extraction_service import ExtractionService
from app.services.exceptions import LLMLimitError
from app.api.deps import get_extraction_service

router = APIRouter(
    prefix="/extract",
    tags=["extraction"],
)


@router.post("", response_model=ExternalModulesExtractionResponse)
def extract_raw_text(
    payload: ExternalModulesExtractionRequest,
    extraction_service: ExtractionService = Depends(get_extraction_service),
) -> ExternalModulesExtractionResponse:
    """
    Extract raw text from external module sources (PDFs, URLs, files).
    """

    try:
        raw_text_external_module = extraction_service.extract_text(
            payload.external_module_document, payload.mime_type
        )
        return ExternalModulesExtractionResponse(raw_text_external_module=raw_text_external_module)
    except LLMLimitError as exc:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
