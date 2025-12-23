from __future__ import annotations

from app.api.schemas.module_dto import ModuleRead
from app.db.models import TumModule


def serialize_module(module: TumModule) -> ModuleRead:
    title = module.title_en or module.title_de or ""
    description = module.content or module.intended_learning_outcomes or ""
    credits = float(module.credits) if module.credits is not None else 0.0

    return ModuleRead(
        id=module.module_id,
        moduleNo=module.module_id,
        title=title,
        credits=credits,
        description=description,
        professorName=module.professor_name,
        professorId=None,
    )
