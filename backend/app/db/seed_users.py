"""Seed user accounts (admin and professors) during application startup."""

import json
import logging
from pathlib import Path

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import hash_password
from app.db.models import User

logger = logging.getLogger(__name__)


def seed_admin_account(session: Session) -> None:
    """Create admin account if it doesn't exist."""
    settings = get_settings()
    
    admin_id = settings.admin_username  # e.g., "admin.tum"
    
    # Check if admin already exists
    existing_admin = session.query(User).filter(User.id == admin_id).first()
    
    if existing_admin:
        logger.info("Admin account already exists")
        return
    
    # Create admin user with username as ID
    admin = User(
        id=admin_id,
        first_name=settings.admin_first_name,
        last_name=settings.admin_last_name,
        email=f"{admin_id}@tum.de",
        password_hash=hash_password(settings.admin_password),
        role="admin",
        matriculation_number=None,
        is_active=True
    )
    
    session.add(admin)
    session.commit()
    
    logger.info(f"✅ Admin account created: {admin_id}")
    logger.info(f"📧 Email: {admin.email}")
    logger.info(f"🔑 Password: {settings.admin_password}")


def seed_professor_accounts(session: Session) -> None:
    """Create professor accounts from generated JSON file in utils directory."""
    # Path to professor accounts file (in utils directory at project root)
    accounts_file = Path(__file__).parent.parent.parent / "utils" / "professor_accounts.json"
    
    if not accounts_file.exists():
        logger.warning(f"Professor accounts file not found at {accounts_file}")
        logger.info("Run 'python -m app.utils.generate_professor_accounts' to generate professor accounts")
        return
    
    # Load professor accounts
    with open(accounts_file, 'r', encoding='utf-8') as f:
        accounts = json.load(f)
    
    created_count = 0
    existing_count = 0
    
    for account in accounts:
        username = account['username']  # e.g., "john.smith"
        
        # Check if professor already exists (username is the ID)
        existing = session.query(User).filter(User.id == username).first()
        if existing:
            existing_count += 1
            continue
        
        # Create professor user with username as ID
        professor = User(
            id=username,
            first_name=account['first_name'],
            last_name=account['last_name'],
            email=None,
            password_hash=hash_password(account['password']),
            role="professor",
            matriculation_number=None,
            modules_responsible_for=account.get('courses', []),
            is_active=True
        )
        
        session.add(professor)
        created_count += 1
    
    session.commit()
    
    logger.info(f"✅ Professor accounts: {created_count} created, {existing_count} already exist")
    if created_count > 0:
        logger.info(f"📁 Check {accounts_file} for login credentials")


def seed_all_users(session: Session) -> None:
    """Seed all default users (admin and professors)."""
    logger.info("Starting user seed process...")
    
    seed_admin_account(session)
    seed_professor_accounts(session)
    
    logger.info("User seed process complete")
