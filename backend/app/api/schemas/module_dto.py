from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class ModuleBase(BaseModel):
    moduleNo: str = Field(examples=["IN0001"])
    title: str
    credits: float = Field(ge=0, le=30)
    description: str
    professorName: Optional[str] = None


class ModuleCreate(ModuleBase):
    pass


class ModuleRead(ModuleBase):
    id: str
    professorId: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)
