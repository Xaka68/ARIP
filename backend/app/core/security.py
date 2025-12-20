from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any

from jose import JWTError, jwt
from passlib.context import CryptContext

from app.core.config import get_settings

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    """Hash a plain-text password for storage."""

    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plain-text password against its hash."""

    return pwd_context.verify(plain_password, hashed_password)


def create_access_token(
    data: dict[str, Any],
    expires_delta: timedelta | None = None,
) -> str:
    """Create a signed JWT access token with optional expiration."""

    settings = get_settings()
    to_encode = data.copy()
    now = datetime.now(timezone.utc)
    expire = now + (
        expires_delta or timedelta(minutes=settings.access_token_expire_minutes)
    )
    to_encode.update({"iat": now, "exp": expire})
    #iat = Issued At, exp = Expiration Time
    return jwt.encode(
        to_encode, settings.jwt_secret, algorithm=settings.jwt_algorithm
    )


def decode_access_token(
    token: str, algorithms: list[str] | None = None
) -> dict[str, Any]:
    """Decode and validate a JWT access token."""

    settings = get_settings()
    return jwt.decode(
        token, settings.jwt_secret, algorithms=algorithms or [settings.jwt_algorithm]
    )


def is_token_valid(
    token: str, algorithms: list[str] | None = None
) -> bool:
    """Return True if the token is valid, otherwise False."""

    try:
        decode_access_token(token, algorithms=algorithms)
    except JWTError:
        return False
    return True



