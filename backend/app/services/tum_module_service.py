
# TODO : Implement tools to interact with TUM module system @Louis, @Salma, @Jerry

from __future__ import annotations

"""Service layer for TUM module operations."""

from typing import List

from sqlalchemy.orm import Session

from app.db.models import TumModule
from app.repositories.tum_modules_repository.tum_module_repository import (
    TumModuleRepository,
)
from app.schemas.tum_modules.tum_modules_dto import TUMModuleRead


class TUMModuleService:
    """Provide read operations for TUM modules."""

    def __init__(self, repo: TumModuleRepository | None = None) -> None:
        self.repo = repo or TumModuleRepository()

    def list_modules(self, session: Session, offset: int = 0, limit: int = 100) -> List[TUMModuleRead]:
        """Return TUM modules mapped to frontend schema."""

        modules: list[TumModule] = self.repo.list(session, offset=offset, limit=limit)
        results: list[TUMModuleRead] = []
        for m in modules:
            results.append(
                TUMModuleRead(
                    id=m.module_id,
                    moduleNo=m.module_id,
                    title=m.title_en or m.title_de or "",
                    description=m.content or "",
                    credits=float(m.credits) if m.credits is not None else 0.0,
                    professorName=m.responsible_for_module,
                    professorId=None,
                )
            )
        return results
    
    def get_module(self, session: Session, module_id: str) -> TUMModuleRead | None:
        """Return a single TUM module mapped to frontend schema."""

        module: TumModule | None = self.repo.get(session, module_id)
        if module is None:
            return None
        
        return TUMModuleRead(
            id=module.module_id,
            moduleNo=module.module_id,
            title=module.title_en or module.title_de or "",
            description=module.content or "",
            credits=float(module.credits) if module.credits is not None else 0.0,
            professorName=module.responsible_for_module,
            professorId=None,
        )
