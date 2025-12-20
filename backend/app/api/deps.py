from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.security import decode_access_token
from app.db.models import User
from app.db.session import get_db
from app.repositories.user_repository.user_repository import UserRepository


# Placeholder service definitions; implementations will be added later.


oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")


def get_current_user(
    token: str = Depends(oauth2_scheme),
    session: Session = Depends(get_db),
) -> User:
    """Resolve the current user from a JWT access token."""

    credentials_error = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = decode_access_token(token)
        subject = payload.get("subject")
        if subject is None:
            raise credentials_error
        user_id = int(subject)
    except (JWTError, ValueError):
        raise credentials_error

    user = UserRepository().get_user(session, user_id)
    if user is None or not user.is_active:
        raise credentials_error
    return user


def require_role(*roles: str):
    """Dependency factory enforcing that the current user has an allowed role."""

    def _require_role(user: User = Depends(get_current_user)) -> User:
        if user.role not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions",
            )
        return user

    return _require_role















"""
class AIService:
    ""Stub for AI operations.""


class ModuleService:
    ""Stub for module operations.""


class SubmissionService:
    ""Stub for submission operations."" 

class StudentPDFParsingService:
    ""Stub for student PDF parsing.""


class TUMPDFParsingService:
    ""Stub for TUM PDF parsing.""

class EmbeddingService:
    ""Stub for text embedding.""


class VectorDatabaseService:
    ""Stub for vector database operations.""


class SummaryGenerationService:
    ""Stub for summary generation.""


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

"""