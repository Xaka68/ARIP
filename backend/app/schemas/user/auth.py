"""Pydantic schemas for authentication requests and responses."""

from __future__ import annotations

from pydantic import BaseModel


class Token(BaseModel):
    """JWT response payload."""

    access_token: str
    token_type: str


class Login(BaseModel):
    """Credentials payload for login endpoints."""

    email: str
    password: str
