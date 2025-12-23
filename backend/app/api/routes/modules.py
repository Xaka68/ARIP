from typing import List

from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps import get_module_service
from app.api.schemas.module_dto import ModuleCreate, ModuleRead
from app.api.serializers.modules import serialize_module
from app.services.exceptions import ModuleExistsError
from app.services.tum_module_service import ModuleService

router = APIRouter(prefix="/modules", tags=["modules"])


@router.get("", response_model=List[ModuleRead])
def list_modules(
    service: ModuleService = Depends(get_module_service),
) -> List[ModuleRead]:
    return [serialize_module(module) for module in service.list_modules()]


@router.post("", response_model=ModuleRead, status_code=status.HTTP_201_CREATED)
def create_module(
    module: ModuleCreate,
    service: ModuleService = Depends(get_module_service),
) -> ModuleRead:
    try:
        created = service.create_module(module)
        return serialize_module(created)
    except ModuleExistsError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Module with this number already exists.",
        ) from None
