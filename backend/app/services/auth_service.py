from __future__ import annotations

"""Authentication service for verifying credentials and issuing JWTs.

Provides AuthService used to authenticate users, issue JWT access tokens,
and register new user accounts.
"""

from sqlalchemy.orm import Session

from app.core.security import create_access_token, verify_password
from app.db.models import User
from app.repositories.user_repository.dto import UserCreate
from app.repositories.user_repository.user_repository import UserRepository


class AuthService:
    """Service layer for authentication workflows."""

    def __init__(self, user_repo: UserRepository | None = None) -> None:
        self._users = user_repo or UserRepository()

    def authenticate_user(self, session: Session, email: str, password: str) -> User | None:
        """Return a user when credentials are valid, otherwise None."""

        user = self._users.get_user_by_email(session, email)
        if user is None:
            return None
        if not verify_password(password, user.password_hash):
            return None
        return user
    
    def authenticate_by_identifier(self, session: Session, identifier: str, password: str) -> User | None:
        """Authenticate user by email, matriculation number, or username."""
        
        user = self._users.get_user_by_identifier(session, identifier)
        if user is None:
            return None
        if not verify_password(password, user.password_hash):
            return None
        return user

    def issue_token(self, user: User) -> str:
        """Issue a JWT access token with subject and role claims."""

        payload = {"subject": user.id, "role": user.role}
        return create_access_token(payload)

    def register_user(self, session: Session, payload: UserCreate) -> User:
        """Create a user account using repository hashing logic."""

        return self._users.create_user(session, payload)
    
    def register_student(self, session: Session, payload: UserCreate) -> User:
        """Create a student account with matriculation number and link existing applications."""
        
        user = self._users.create_student(session, payload)
        
        # Link any existing applications submitted before registration
        from app.db.models import Application
        existing_applications = session.query(Application).filter(
            Application.matriculation_number == user.matriculation_number,
            Application.student_id.is_(None)  # Only link unlinked applications
        ).all()
        
        if existing_applications:
            for app in existing_applications:
                app.student_id = user.id
            session.commit()
        
        return user
