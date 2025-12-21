from sqlalchemy.orm import Session

from app.db.models import ExternalModule


class ExtractionService:
    """
    Service responsible for handling extracted text
    from uploaded external module documents.
    """

    def store_extracted_text(
        self,
        session: Session,
        external_module_id: int,
        extracted_text: str,
    ) -> ExternalModule:
        """
        Store extracted text for an external module.

        This text will later be used as input for AI processing.
        """

        module = session.get(ExternalModule, external_module_id)

        if module is None:
            raise ValueError("External module not found")

        module.extracted_description = extracted_text

        session.commit()
        session.refresh(module)

        return module
