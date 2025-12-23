from __future__ import annotations

from sqlalchemy.orm import Session

from app.api.schemas.module_dto import ModuleCreate
from app.db.models import TumModule
from app.repositories.tum_modules_repository.dto import TumModulePayload
from app.repositories.tum_modules_repository.tum_module_repository import (
    TumModuleRepository,
)
from app.services.exceptions import ModuleExistsError


class ModuleService:
    """Business logic for TUM modules."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.repo = TumModuleRepository()

    def list_modules(self) -> list[TumModule]:
        return self.repo.list(self.db)

    def get_module(self, module_id: str) -> TumModule | None:
        return self.repo.get(self.db, module_id)

    def create_module(self, payload: ModuleCreate) -> TumModule:
        if self.repo.get(self.db, payload.moduleNo) is not None:
            raise ModuleExistsError

        data = TumModulePayload(
            module_id=payload.moduleNo,
            title_en=payload.title,
            credits=payload.credits,
            content=payload.description,
            professor_name=payload.professorName,
        )
        return self.repo.create(self.db, data)
