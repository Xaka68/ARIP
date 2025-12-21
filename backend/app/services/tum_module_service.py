from sqlalchemy.orm import Session

from app.db.models import TumModule


class TumModuleService:
    """
    Service for accessing TUM module catalog data.
    Read-only service.
    """

    def get_module(self, session: Session, module_id: str) -> TumModule | None:
        """
        Retrieve a single TUM module by its module_id.
        """
        return session.get(TumModule, module_id)

    def list_modules(self, session: Session) -> list[TumModule]:
        """
        Retrieve all available TUM modules.
        """
        return session.query(TumModule).all()
