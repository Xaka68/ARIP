from fastapi import Depends
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.db.session import get_db
from app.services.application_submission_service import SubmissionService
from app.services.ai_service import AIService
from app.services.extraction_service import ExtractionService
from app.services.tum_module_service import ModuleService


def get_settings_dep() -> Settings:
    return get_settings()


def get_db_session(db: Session = Depends(get_db)) -> Session:
    return db


def get_ai_service(
    settings: Settings = Depends(get_settings_dep),
) -> AIService:
    return AIService(settings)


def get_extraction_service() -> ExtractionService:
    return ExtractionService()


def get_module_service(db: Session = Depends(get_db_session)) -> ModuleService:
    return ModuleService(db)


def get_submission_service(
    db: Session = Depends(get_db_session),
) -> SubmissionService:
    return SubmissionService(db)
