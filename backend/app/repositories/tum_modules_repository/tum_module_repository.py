from __future__ import annotations

"""Repository layer for TumModule CRUD operations."""

from dataclasses import asdict, dataclass
from typing import Any
from dataclasses import fields
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import TumModule
from app.repositories.dataclasses_for_repositories import (
    TumModuleUpdate,
    TumModulePayload,
)

class TumModuleRepository:
    """CRUD operations for TumModule records with payload helpers to avoid huge parameter lists."""

    def get(self, session: Session, module_id: str) -> TumModule | None:
        return session.get(TumModule, module_id)

    def list(self, session: Session, offset: int = 0, limit: int = 100) -> list[TumModule]:
        result = session.execute(
            select(TumModule).offset(offset).limit(limit)
        )
        return list(result.scalars())

    def create(self, session: Session, payload: TumModulePayload) -> TumModule:
        module = TumModule(**payload.to_dict())
        session.add(module)
        session.commit()
        session.refresh(module)
        return module
    
    def clean_and_create(self, session: Session, data: dict[str, Any]) -> TumModule:
        clean = self._filter_payload(data)
        payload = TumModulePayload(**clean)
        return self.create(session, payload)

    def create(self, session: Session, **kwargs) -> TumModule:
        return self.clean_and_create(session, kwargs)

    def update(self, session: Session, module_id: str, payload: TumModuleUpdate) -> TumModule:
        module = session.get(TumModule, module_id)
        if module is None:
            raise ValueError(f"TumModule {module_id} not found")

        for key, value in payload.to_dict().items():
            setattr(module, key, value)

        session.commit()
        session.refresh(module)
        return module

    def delete(self, session: Session, module_id: str) -> None:
        module = session.get(TumModule, module_id)
        if module is None:
            return

        session.delete(module)
        session.commit()

        
    def _filter_payload(self, data: dict[str, Any]) -> dict[str, Any]:
        allowed = {f.name for f in fields(TumModulePayload)}
        return {k: v for k, v in data.items() if k in allowed}
        
