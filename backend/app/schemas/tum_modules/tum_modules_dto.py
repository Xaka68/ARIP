"""Response schema for TUM modules aligned with frontend expectations."""

from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, ConfigDict


class TUMModuleRead(BaseModel):
    """Frontend-facing TUM module representation."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    moduleNo: str
    title: str
    description: str
    credits: float
    professorName: Optional[str] = None
    professorId: Optional[str] = None
