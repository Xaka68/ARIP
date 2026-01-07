from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps import get_ai_service, get_extraction_service
from app.schemas.ai_dto import (
    CreditSystemTranslation,
    GradingSystemTranslation,
    SystemTranslationRequest,
)
from app.services.ai_service import AIService
from app.services.exceptions import LLMLimitError
from app.services.extraction_service import ExtractionService

router = APIRouter(
    prefix="/ai/system-translation",
    tags=["ai"],
)


@router.post("/credit", response_model=CreditSystemTranslation)
def translate_credit_system(
    payload: SystemTranslationRequest,
    extraction_service: ExtractionService = Depends(get_extraction_service),
    ai_service: AIService = Depends(get_ai_service),
) -> CreditSystemTranslation:
    return _translate_payload(
        payload,
        extraction_service,
        lambda text: ai_service.translate_credit_system(text),
    )


@router.post("/grading", response_model=GradingSystemTranslation)
def translate_grading_system(
    payload: SystemTranslationRequest,
    extraction_service: ExtractionService = Depends(get_extraction_service),
    ai_service: AIService = Depends(get_ai_service),
) -> GradingSystemTranslation:
    return _translate_payload(
        payload,
        extraction_service,
        lambda text: ai_service.translate_grading_system(text),
    )


def _translate_payload(
    payload: SystemTranslationRequest,
    extraction_service: ExtractionService,
    translate_fn,
):
    try:
        raw_text = extraction_service.extract_text(
            payload.document_base64, payload.mime_type
        )
        return translate_fn(raw_text)
    except LLMLimitError as exc:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=str(exc)
        ) from exc
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
