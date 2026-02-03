from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.db.models import User
from app.repositories.user_repository.dto import UserCreate


class UserRepository:
    """Repository for User CRUD operations."""

    def get_user(self, session: Session, user_id: str) -> User | None:
        """Get a user by ID (matriculation number for students, username for others)."""
        return session.query(User).filter(User.id == user_id).first()

    def get_user_by_email(self, session: Session, email: str) -> User | None:
        """Get a user by email address."""
        return session.query(User).filter(User.email == email).first()

    def get_user_by_identifier(self, session: Session, identifier: str) -> User | None:
        """
        Get user by identifier (ID, matriculation number, or email).
        
        For students: ID is the matriculation number
        For professors/admins: ID is the username (first.last)
        Also supports email lookup as fallback.
        """
        # Try direct ID lookup first (matriculation number or username)
        user = self.get_user(session, identifier)
        if user:
            return user
        
        # Fallback: try email
        return self.get_user_by_email(session, identifier)

    def create_student(self, session: Session, payload: UserCreate) -> User:
        """
        Create a student user with matriculation number as ID.
        
        Args:
            session: Database session
            payload: User creation data (must include matriculation_number)
            
        Returns:
            Created User instance
            
        Raises:
            ValueError: If matriculation number is missing or already exists
        """
        if not payload.matriculation_number:
            raise ValueError("Matriculation number is required for student registration")
        
        # Check if matriculation number already exists
        existing = session.query(User).filter(
            User.id == payload.matriculation_number
        ).first()
        if existing:
            raise ValueError("A student with this matriculation number already exists")
        
        # Create user with matriculation number as ID
        user = User(
            id=payload.matriculation_number,
            first_name=payload.first_name,
            last_name=payload.last_name,
            email=payload.email,
            password_hash=hash_password(payload.password),
            role="student",
            matriculation_number=payload.matriculation_number,
            is_active=True,
        )
        
        session.add(user)
        session.commit()
        session.refresh(user)
        
        return user

    def create_user(self, session: Session, payload: UserCreate) -> User:
        """
        Create a user (professor or admin) with username as ID.
        
        For students, use create_student() instead.
        For professors/admins, ID = first_name.last_name (lowercase).
        
        Args:
            session: Database session
            payload: User creation data
            
        Returns:
            Created User instance
            
        Raises:
            ValueError: If username already exists
        """
        if payload.role == "student":
            return self.create_student(session, payload)
        
        # Generate username-based ID for professors/admins
        username = f"{payload.first_name}.{payload.last_name}".lower()
        
        # Check if username already exists
        existing = session.query(User).filter(User.id == username).first()
        if existing:
            raise ValueError(f"A user with username '{username}' already exists")
        
        # Check if email already exists (if provided)
        if payload.email:
            existing_email = self.get_user_by_email(session, payload.email)
            if existing_email:
                raise ValueError(f"A user with email '{payload.email}' already exists")
        
        user = User(
            id=username,
            first_name=payload.first_name,
            last_name=payload.last_name,
            email=payload.email,
            password_hash=hash_password(payload.password),
            role=payload.role,
            matriculation_number=None,
            is_active=True,
        )
        
        session.add(user)
        session.commit()
        session.refresh(user)
        
        return user

    def list_users(self, session: Session) -> list[User]:
        """List all users."""
        return list(session.query(User).all())
