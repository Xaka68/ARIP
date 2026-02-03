"""Pydantic schemas for user creation and read responses."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class UserCreate(BaseModel):
    """Payload for creating a user account with a plain-text password."""

    first_name: str
    last_name: str
    password: str
    role: str
    email: str | None = None
    matriculation_number: str | None = None # only for students


class UserRead(BaseModel):
    """API representation of a user record."""

    model_config = ConfigDict(from_attributes=True)

    id: str  # String ID: matriculation number for students, username for others
    first_name: str
    last_name: str
    matriculation_number: str | None = None # only for students
    email: str | None = None
    role: str
    is_active: bool = True
    created_at: datetime | None = None
    modules_responsible_for: list[str] | None = None
