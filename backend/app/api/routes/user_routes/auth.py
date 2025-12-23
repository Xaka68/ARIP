from __future__ import annotations
from multiprocessing import AuthenticationError

"""Authentication routes for login and registration."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.repositories.user_repository.user_repository import UserRepository
from app.schemas.user.auth import Login, Token
from app.schemas.user.user import UserCreate, UserRead
from app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=Token)
def login(payload: Login, session: Session = Depends(get_db)) -> Token:
    """Authenticate a user and return a JWT access token."""

    service = AuthService()
    user = service.authenticate_user(session, payload.email, payload.password)
    if user is None:
        raise AuthenticationError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    token = service.issue_token(user)
    return Token(access_token=token, token_type="bearer")
