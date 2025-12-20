from __future__ import annotations

"""Endpoints for TUM module retrieval."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.tum_modules.tum_modules_dto import TUMModuleRead
from app.services.tum_module_service import TUMModuleService

router = APIRouter(prefix="/modules", tags=["modules"])


@router.get("", response_model=list[TUMModuleRead])
def list_modules(
    session: Session = Depends(get_db),
    service: TUMModuleService = Depends(TUMModuleService),
) -> list[TUMModuleRead]:
    """Return a list of TUM modules."""

    return service.list_modules(session)
