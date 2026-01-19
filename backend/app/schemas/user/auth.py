"""Pydantic schemas for authentication requests and responses."""

from __future__ import annotations

from pydantic import BaseModel

from app.schemas.user.user import UserRead


class Token(BaseModel):
    """JWT response payload."""

    access_token: str
    token_type: str


class LoginResponse(BaseModel):
    """Login response with token and user details."""

    access_token: str
    token_type: str
    user: UserRead


class Login(BaseModel):
    """Credentials payload for login endpoints."""

    identifier: str  # Can be email or matriculation number
    password: str
