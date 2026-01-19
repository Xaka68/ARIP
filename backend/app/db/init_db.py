from __future__ import annotations

import logging
import time

from sqlalchemy import text
from sqlalchemy.exc import OperationalError

from app.db.base import Base
from app.db.seed_modules import seed_tum_modules
from app.db.seed_users import seed_all_users
from app.db.session import get_engine, get_session_factory

logger = logging.getLogger(__name__)


def init_db(retries: int = 10, delay_seconds: float = 1.0) -> None:
    engine = get_engine()
    for attempt in range(retries):
        try:
            with engine.connect() as connection:
                connection.execute(text("SELECT 1"))
            break
        except OperationalError:
            if attempt == retries - 1:
                raise
            time.sleep(delay_seconds)

    Base.metadata.create_all(bind=engine)

    session = get_session_factory()()
    try:
        seed_tum_modules(session)
        seed_all_users(session)  # Seed admin and professor accounts
    finally:
        session.close()
