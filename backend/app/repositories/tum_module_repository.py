from __future__ import annotations

"""Repository layer for TumModule CRUD operations."""

from dataclasses import asdict, dataclass
from decimal import Decimal
from typing import Any
from dataclasses import fields
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import TumModule


@dataclass
class TumModulePayload:
    """Data container for creating TumModule records; keep call sites tidy with many optional fields."""

    module_id: str
    title_en: str | None = None
    title_de: str | None = None
    credits: Decimal | None = None
    level: str | None = None
    total_hours: int | None = None
    module_area: str | None = None
    description_of_examination_method: str | None = None
    repeat_examination: str | None = None
    prerequisites: str | None = None
    content: str | None = None
    intended_learning_outcomes: str | None = None
    teaching_and_learning_methods: str | None = None
    media: str | None = None
    reading_list: str | None = None
    courses: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return {key: value for key, value in asdict(self).items() if value is not None}


@dataclass
class TumModuleUpdate:
    """Partial update payload; only non-None fields are applied."""

    title_en: str | None = None
    title_de: str | None = None
    credits: Decimal | None = None
    level: str | None = None
    total_hours: int | None = None
    module_area: str | None = None
    description_of_examination_method: str | None = None
    repeat_examination: str | None = None
    prerequisites: str | None = None
    content: str | None = None
    intended_learning_outcomes: str | None = None
    teaching_and_learning_methods: str | None = None
    media: str | None = None
    reading_list: str | None = None
    courses: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return {key: value for key, value in asdict(self).items() if value is not None}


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
        
