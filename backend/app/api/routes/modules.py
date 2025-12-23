from typing import List

from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps import get_module_service
from app.db.models import TumModule
from app.schemas.module_dto import ModuleCreate, ModuleRead
from app.services.exceptions import ModuleExistsError
from app.services.tum_module_service import ModuleService

router = APIRouter(prefix="/modules", tags=["modules"])


def _serialize_module(module: TumModule) -> ModuleRead:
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


@router.get("", response_model=List[ModuleRead])
def list_modules(
    service: ModuleService = Depends(get_module_service),
) -> List[ModuleRead]:
    return [_serialize_module(module) for module in service.list_modules()]


@router.post("", response_model=ModuleRead, status_code=status.HTTP_201_CREATED)
def create_module(
    module: ModuleCreate,
    service: ModuleService = Depends(get_module_service),
) -> ModuleRead:
    try:
        created = service.create_module(module)
        return _serialize_module(created)
    except ModuleExistsError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Module with this number already exists.",
        ) from None
