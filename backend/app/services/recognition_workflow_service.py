from typing import List

from sqlalchemy.orm import Session

from app.services.ai_service import AIService
from app.services.extraction_service import ExtractionService
from app.services.tum_module_service import TumModuleService
from app.services.application_submission_service import ApplicationSubmissionService
from app.core.config import Settings


class RecognitionWorkflowService:
    """
    Orchestrates the AI-assisted module recognition workflow.

    This service coordinates:
    - application submission rules
    - text extraction
    - AI-based comparison
    - reference TUM module access

    It does NOT implement AI logic itself.
    """

    def __init__(self, settings: Settings):
        self.ai_service = AIService(settings)
        self.extraction_service = ExtractionService()
        self.tum_module_service = TumModuleService()
        self.submission_service = ApplicationSubmissionService()

    def run_ai_recognition(
        self,
        session: Session,
        external_modules_raw_texts: List[str],
        tum_module_id: str,
    ):
        """
        Run AI-assisted recognition for multiple external modules
        against one TUM module.
        """

        # Step 1: Extract structured data from ALL external modules
        extracted_modules = []
        for raw_text in external_modules_raw_texts:
            extracted = self.ai_service.extract_module_data(raw_text)
            extracted_modules.append(extracted)

        # Step 2: Load reference TUM module
        tum_module = self.tum_module_service.get_module(session, tum_module_id)
        if tum_module is None:
            raise ValueError("TUM module not found")

        # Step 3: Compare using AI (AIService supports lists)
        evaluation = self.ai_service.compare_module_data(
            extracted_data=extracted_modules,
            reference_data=tum_module.__dict__,
        )

        return evaluation
