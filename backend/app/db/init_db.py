from app.db import models  # noqa: F401 keep import for side effects
from app.db.base import Base
from sqlalchemy.orm import Session

from app.db.default_data import DEFAULT_MODULES
from app.db.session import get_engine, get_session_factory


def seed_default_modules(db: Session) -> None:
    from app.db.models import Module  # imported lazily to avoid circular import

    for entry in DEFAULT_MODULES:
        if db.query(Module).filter(Module.module_no == entry["module_no"]).first():
            continue
        db.add(Module(**entry))
    db.commit()


def init_db() -> None:
    Base.metadata.create_all(bind=get_engine())
    SessionLocal = get_session_factory()
    db = SessionLocal()
    try:
        seed_default_modules(db)
    finally:
        db.close()
