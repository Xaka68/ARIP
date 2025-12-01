from typing import List

from app.repositories.modules import ModuleRepository
from app.schemas.module_schema import ModuleCreate
from app.services.exceptions import ModuleExistsError


class ModuleService:
    """Business logic for modules."""

    def __init__(self, db):
        self.repo = ModuleRepository(db)

    def list_modules(self) -> List:
        return self.repo.list()

    def get_module(self, module_id):
        return self.repo.get_by_id(module_id)

    def create_module(self, payload: ModuleCreate):
        existing = self.repo.get_by_module_no(payload.module_no)
        if existing:
            raise ModuleExistsError

        return self.repo.create(
            module_no=payload.module_no,
            title=payload.title,
            credits=payload.credits,
            description=payload.description,
        )
