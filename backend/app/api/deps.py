from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.db.session import get_db
from app.services.application_submission_service import SubmissionService
from app.services.ai_service import AIService
from app.services.extraction_service import ExtractionService
from app.services.tum_module_service import ModuleService
from app.core.security import decode_access_token
from app.db.models import User
from app.repositories.user_repository.user_repository import UserRepository


def get_settings_dep() -> Settings:
    return get_settings()


def get_db_session(db: Session = Depends(get_db)) -> Session:
    return db


def get_ai_service(
        settings: Settings = Depends(get_settings_dep),
) -> AIService:
    return AIService(settings)


def get_extraction_service(
        ai_service: AIService = Depends(get_ai_service),
) -> ExtractionService:
    return ExtractionService(ai_service)


def get_module_service(db: Session = Depends(get_db_session)) -> ModuleService:
    return ModuleService(db)


def get_submission_service(
        db: Session = Depends(get_db_session),
) -> SubmissionService:
    return SubmissionService(db)


def get_current_user(
        token: str = Depends(OAuth2PasswordBearer(tokenUrl="auth/token")),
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
        user_id = subject
    except (JWTError, ValueError):
        raise credentials_error

    user = UserRepository().get_user(session, user_id)
    if user is None or not user.is_active:
        raise credentials_error
    return user


def get_current_user_optional(
        token: str | None = Depends(OAuth2PasswordBearer(tokenUrl="auth/token", auto_error=False)),
        session: Session = Depends(get_db),
) -> User | None:
    """Resolve the current user from a JWT token, or return None if not authenticated."""
    if token is None:
        return None
    
    try:
        payload = decode_access_token(token)
        subject = payload.get("subject")
        if subject is None:
            return None
        user_id = subject
    except (JWTError, ValueError):
        return None

    user = UserRepository().get_user(session, user_id)
    if user is None or not user.is_active:
        return None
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


def get_professor_map(db: Session = Depends(get_db_session)) -> dict[str, str]:
    """
    Build a mapping of module_id -> professor_user_id.
    
    Queries all professors and builds a lookup dict from their
    assigned modules to their user IDs.
    """
    mapping: dict[str, str] = {}
    professors = db.query(User).filter(User.role == "professor").all()
    for prof in professors:
        if prof.modules_responsible_for:
            for module_id in prof.modules_responsible_for:
                mapping[module_id] = prof.id
    return mapping

