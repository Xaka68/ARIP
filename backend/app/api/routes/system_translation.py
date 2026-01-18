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
    """
    Translate a foreign university's credit system to ECTS equivalents.
    
    Accepts a base64-encoded document (PDF, image, etc.) containing credit system
    information, extracts the text using AI, then uses LangChain + Gemini to:
    - Identify conversion principles (workload hours, program credits, etc.)
    - Calculate ECTS conversion formulas
    - Provide step-by-step calculation examples
    
    Returns:
        CreditSystemTranslation with conversion formulas and calculation steps
        
    Raises:
        HTTPException 429: LLM rate limit exceeded
        HTTPException 400: Invalid document or mime type
    """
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
    """
    Translate a foreign university's grading system to TUM's 1.0-5.0 scale.
    
    Accepts a base64-encoded document containing grading scale information,
    extracts the text using AI, then applies the Modified Bavarian Formula:
    X = 1 + 3(Nmax - Nd)/(Nmax - Nmin)
    
    Where:
    - X = TUM grade (1.0-5.0)
    - Nmax = upper bound of foreign scale
    - Nmin = lower bound of foreign scale  
    - Nd = foreign grade achieved
    
    Returns:
        GradingSystemTranslation with conversion formula and calculation steps
        
    Raises:
        HTTPException 429: LLM rate limit exceeded
        HTTPException 400: Invalid document or mime type
    """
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
    """
    Internal helper that orchestrates the two-step translation process.
    
    Step 1: Extract raw text from the uploaded document using ExtractionService
    Step 2: Pass extracted text to the AI translation function (credit or grading)
    
    Args:
        payload: Request containing base64 document and mime type
        extraction_service: Service to extract text from documents
        translate_fn: Lambda function calling either translate_credit_system 
                     or translate_grading_system on AIService
                     
    Returns:
        Translation result (CreditSystemTranslation or GradingSystemTranslation)
        
    Raises:
        HTTPException 429: LLM rate limit exceeded
        HTTPException 400: Document extraction or translation failed
    """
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
