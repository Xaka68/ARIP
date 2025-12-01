from typing import List, Optional

from sqlalchemy.orm import Session

from app.db.models import Module


class ModuleRepository:
    """Data access layer for modules."""

    def __init__(self, db: Session):
        self.db = db

    def list(self) -> List[Module]:
        return self.db.query(Module).order_by(Module.module_no).all()

    def get_by_id(self, module_id) -> Optional[Module]:
        return self.db.get(Module, module_id)

    def get_by_module_no(self, module_no: str) -> Optional[Module]:
        return (
            self.db.query(Module)
            .filter(Module.module_no.ilike(module_no))
            .first()
        )

    def create(self, *, module_no: str, title: str, credits: int, description: str) -> Module:
        record = Module(
            module_no=module_no,
            title=title,
            credits=credits,
            description=description,
        )
        self.db.add(record)
        self.db.commit()
        self.db.refresh(record)
        return record
