"""Pydantic schemas for user creation and read responses."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class UserCreate(BaseModel):
    """Payload for creating a user account with a plain-text password."""

    first_name: str
    last_name: str
    email: str
    password: str
    matriculation_number: str | None = None # only for students
    role: str


class UserRead(BaseModel):
    """API representation of a user record."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    first_name: str
    last_name: str
    matriculation_number: str | None = None # only for students
    email: str
    role: str
    is_active: bool
    created_at: datetime
