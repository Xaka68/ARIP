from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.db.models import Module
from app.db.session import get_db
from app.schemas.module_schema import ModuleCreate, ModuleRead

router = APIRouter(prefix="/modules", tags=["modules"])


@router.get("", response_model=List[ModuleRead])
def list_modules(db: Session = Depends(get_db)) -> List[Module]:
    return db.query(Module).order_by(Module.module_no).all()


@router.post("", response_model=ModuleRead, status_code=status.HTTP_201_CREATED)
def create_module(module: ModuleCreate, db: Session = Depends(get_db)) -> Module:
    if (
        db.query(Module)
        .filter(Module.module_no.ilike(module.module_no))
        .first()
        is not None
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Module with this number already exists.",
        )

    record = Module(
        module_no=module.module_no,
        title=module.title,
        credits=module.credits,
        description=module.description,
        professor_name=module.professor_name,
        professor_id=module.professor_id,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record
