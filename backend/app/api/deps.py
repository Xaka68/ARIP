from fastapi import Depends

from app.core.config import Settings, get_settings


# Placeholder service definitions; implementations will be added later.
class AIService:
    """Stub for AI operations."""


class ModuleService:
    """Stub for module operations."""


class SubmissionService:
    """Stub for submission operations."""


class StudentPDFParsingService:
    """Stub for student PDF parsing."""


class TUMPDFParsingService:
    """Stub for TUM PDF parsing."""


class EmbeddingService:
    """Stub for text embedding."""


class VectorDatabaseService:
    """Stub for vector database operations."""


class SummaryGenerationService:
    """Stub for summary generation."""


def get_settings_dep() -> Settings:
    return get_settings()


def get_ai_service(
    settings: Settings = Depends(get_settings_dep),
) -> AIService:
    # TODO: inject provider-specific configuration
    return AIService()


def get_module_service() -> ModuleService:
    return ModuleService()


def get_submission_service() -> SubmissionService:
    return SubmissionService()


def get_student_parsing_service() -> StudentPDFParsingService:
    return StudentPDFParsingService()


def get_tum_parsing_service() -> TUMPDFParsingService:
    return TUMPDFParsingService()


def get_embedding_service() -> EmbeddingService:
    return EmbeddingService()


def get_vector_db_service() -> VectorDatabaseService:
    return VectorDatabaseService()


def get_summary_service() -> SummaryGenerationService:
    return SummaryGenerationService()
