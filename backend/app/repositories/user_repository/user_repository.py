from __future__ import annotations

"""Repository functions for user CRUD and lookups."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.db.models import User
from app.repositories.user_repository.dto import UserCreate


class UserRepository:
    """CRUD operations for users with password hashing on create."""

    def create_user(self, session: Session, payload: UserCreate) -> User:
        """Create a user, hashing the supplied plain-text password."""

        data = payload.to_dict()
        password = data.pop("password")
        data["password_hash"] = hash_password(password)

        user = User(**data)
        session.add(user)
        session.commit()
        session.refresh(user)
        return user

    def get_user(self, session: Session, user_id: int) -> User | None:
        """Return a user by primary key."""

        return session.get(User, user_id)

    def get_user_by_email(self, session: Session, email: str) -> User | None:
        """Return a user by email address, or None if not found."""

        stmt = select(User).where(User.email == email)
        return session.execute(stmt).scalar_one_or_none()

    def delete_user(self, session: Session, user_id: int) -> None:
        """Delete a user by primary key if it exists."""

        user = session.get(User, user_id)
        if user is None:
            return

        session.delete(user)
        session.commit()
