"""RAG Service for TUM Module Suggestions.

This service uses OpenAI embeddings + InMemoryVectorStore to find matching
TUM modules based on external module content and learning outcomes.
"""

import logging
from typing import List, Optional

from langchain_openai import OpenAIEmbeddings
from langchain_core.vectorstores import InMemoryVectorStore
from langchain_core.documents import Document
from sqlalchemy.orm import Session

from app.db.models import TumModule
from app.db.models import TumModule
from app.schemas.ai_dto import ModuleSuggestion, ContentAndOutcomes
from app.core.config import get_settings
from app.services.ai_service import AIService

logger = logging.getLogger(__name__)


class RAGService:
    """Service for finding matching TUM modules using vector similarity search."""

    def __init__(self, db_session: Session):
        """Initialize RAG service and build vector store from TUM modules.
        
        Args:
            db_session: SQLAlchemy session for loading TUM modules
            ai_service: Optional AIService. If not provided, it will be initialized.
        """
        settings = get_settings()
        self.ai_service = AIService(settings)
        self.embeddings = OpenAIEmbeddings(
            model="text-embedding-3-small",
            api_key=settings.openai_api_key
        )
        self.vector_store = self._build_vector_store(db_session)
        logger.info("RAGService initialized with %d TUM modules", 
                    len(self.vector_store.store) if hasattr(self.vector_store, 'store') else 0)

    def _format_for_embedding(self, content: Optional[str], outcomes: Optional[str]) -> str:
        """Standardized format for all embeddings.
        
        Format:
            content
            <module content/syllabus>
            
            intended learning outcomes:
            <module learning outcomes>
        """
        return f"content\n{content or ''}\n\nintended learning outcomes:\n{outcomes or ''}"

    def _build_vector_store(self, db_session: Session) -> InMemoryVectorStore:
        """Load TUM modules from DB and create embeddings.
        
        Args:
            db_session: SQLAlchemy session
            
        Returns:
            InMemoryVectorStore with TUM module embeddings
        """
        modules = db_session.query(TumModule).all()
        logger.info("Loading %d TUM modules into vector store...", len(modules))
        
        documents = [
            Document(
                page_content=self._format_for_embedding(m.content, m.intended_learning_outcomes),
                metadata={
                    "module_id": m.module_id,
                    "title_en": m.title_en or "",
                    "credits": float(m.credits) if m.credits else None,
                    "level": m.level
                }
            )
            for m in modules
        ]
        
        return InMemoryVectorStore.from_documents(documents, self.embeddings)

    def find_matching_modules(
        self,
        content: str,
        outcomes: str,
        top_k: int = 3
    ) -> List[ModuleSuggestion]:
        """Find top K matching TUM modules.
        
        Args:
            content: Extracted content from external module(s)
            outcomes: Extracted learning outcomes from external module(s)
            top_k: Number of suggestions to return
            
        Returns:
            List of ModuleSuggestion with similarity scores
        """
        query = self._format_for_embedding(content, outcomes)
        results = self.vector_store.similarity_search_with_score(query, k=top_k)
        
        # Prepare data for LLM topic extraction
        tum_modules_content = {
            doc.metadata["module_id"]: doc.page_content
            for doc, _ in results
        }
        
        # Extract common topics using LLM
        common_topics_map = self.ai_service.extract_common_topics(query, tum_modules_content)
        
        suggestions = []
        for doc, score in results:
            module_id = doc.metadata["module_id"]
            topics = common_topics_map.get(module_id, [])
            
            suggestions.append(
                ModuleSuggestion(
                    module_id=module_id,
                    title=doc.metadata["title_en"],
                    similarity_score=score,
                    brief_description=doc.page_content[:200] + "..." if len(doc.page_content) > 200 else doc.page_content,
                    keywords=topics,
                    credits=doc.metadata.get("credits"),
                    level=doc.metadata.get("level")
                )
            )
        
        return suggestions
