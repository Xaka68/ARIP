from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.schemas.ai_dto import (
    ExternalModulesExtractionRequest,
    ExternalModulesExtractionResponse,
    SuggestModulesRequest,
    ModuleSuggestionsResponse,
)
from app.services.extraction_service import ExtractionService
from app.services.ai_service import AIService
from app.services.rag_service import RAGService
from app.services.exceptions import LLMLimitError
from app.api.deps import get_extraction_service, get_ai_service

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


@router.post("/suggest", response_model=ModuleSuggestionsResponse)
def suggest_modules(
    request: Request,
    payload: SuggestModulesRequest,
    ai_service: AIService = Depends(get_ai_service),
) -> ModuleSuggestionsResponse:
    """
    Suggest matching TUM modules based on extracted text(s).
    
    This endpoint accepts one or more raw text strings from external module documents,
    extracts the content and learning outcomes using an LLM, and performs a RAG search
    to find the top 3 matching TUM modules.
    """
    # Get RAGService from app state (initialized at boot)
    rag_service: RAGService = request.app.state.rag_service
    
    try:
        # 1. Extract content/outcomes from raw texts (1 LLM call)
        extracted = ai_service.extract_content_and_outcomes(payload.raw_texts)
        
        # 2. RAG search for matching TUM modules (embeddings only, no LLM)
        suggestions = rag_service.find_matching_modules(
            content=extracted.content or "",
            outcomes=extracted.intended_learning_outcomes or "",
            top_k=3
        )
        
        return ModuleSuggestionsResponse(suggestions=suggestions)
    except LLMLimitError as exc:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(exc)) from exc
