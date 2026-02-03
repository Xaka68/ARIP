"""DTOs for user repository payloads."""

from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Any


def _non_null_dict(payload: Any) -> dict[str, Any]:
    """Convert a dataclass to a dict, dropping None values."""

    return {key: value for key, value in asdict(payload).items() if value is not None}


@dataclass
class UserCreate:
    """Payload for creating a user with a plain-text password."""

    first_name: str
    last_name: str
    password: str
    role: str
    email: str | None = None
    matriculation_number: str | None = None
    is_active: bool | None = None

    def to_dict(self) -> dict[str, Any]:
        return _non_null_dict(self)
