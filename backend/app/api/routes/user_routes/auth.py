from __future__ import annotations

"""Authentication routes for login and registration."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.repositories.user_repository.user_repository import UserRepository
from app.schemas.user.auth import Login, LoginResponse
from app.schemas.user.user import UserCreate, UserRead
from app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=LoginResponse)
def login(payload: Login, session: Session = Depends(get_db)) -> LoginResponse:
    """Authenticate a user with matriculation number/username and password."""
    
    service = AuthService()
    repo = UserRepository()
    
    # Try to authenticate - could be matriculation number for students or username (first_name.last_name) for professors
    user = service.authenticate_by_identifier(session, payload.identifier, payload.password)
    
    if user is None:
        # Check if user exists to provide better error message
        existing_user = repo.get_user_by_identifier(session, payload.identifier)
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect password",
            )
        else:
            # For students, suggest registration
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found. Please register if you are a student.",
            )
    
    token = service.issue_token(user)
    
    # Return token and user details
    return LoginResponse(
        access_token=token,
        token_type="bearer",
        user=UserRead(
            id=user.id,
            first_name=user.first_name,
            last_name=user.last_name,
            email=user.email,
            role=user.role,
            matriculation_number=user.matriculation_number,
            modules_responsible_for=user.modules_responsible_for
        )
    )


@router.post("/register/student", response_model=LoginResponse, status_code=status.HTTP_201_CREATED)
def register_student(payload: UserCreate, session: Session = Depends(get_db)) -> LoginResponse:
    """Register a new student account with matriculation number."""
    
    if payload.role != "student":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This endpoint is only for student registration",
        )
    
    if not payload.matriculation_number:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Matriculation number is required for student registration",
        )
    
    repo = UserRepository()
    
    # Check if matriculation number already exists (it's the ID now)
    from app.db.models import User
    existing = session.query(User).filter(User.id == payload.matriculation_number).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A student with this matriculation number is already registered",
        )
    
    # Check if email already exists (if provided)
    if payload.email:
        existing_email = repo.get_user_by_email(session, payload.email)
        if existing_email:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email already registered",
            )
    
    
    # Create student user
    service = AuthService(repo)
    user = service.register_student(session, payload)
    
    # Auto-login: return JWT token
    token = service.issue_token(user)
    
    return LoginResponse(
        access_token=token,
        token_type="bearer",
        user=UserRead(
            id=user.id,
            first_name=user.first_name,
            last_name=user.last_name,
            email=user.email,
            role=user.role,
            matriculation_number=user.matriculation_number,
            is_active=user.is_active,
            created_at=user.created_at
        )
    )
