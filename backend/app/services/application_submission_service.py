from __future__ import annotations

from sqlalchemy.orm import Session

from app.repositories.application_repository.application_repository import (
    ApplicationAggregateRepository,
)
from app.repositories.application_repository.dto import (
    ApplicationCreate,
    CourseMappingCreate,
    ExternalModuleCreate,
    RecognitionMappingCreate,
    RecognitionMappingMessageCreate,
    RecognitionMappingUpdate,
)
from app.api.schemas.submission_dto import (
    MessageEntry,
    RecognitionUpdate,
    SubmissionCreate,
)
from app.db.models import Application
from app.services.exceptions import RecognitionNotFoundError, SubmissionNotFoundError


class SubmissionService:
    """Business logic for application submissions and recognition updates."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.repo = ApplicationAggregateRepository()

    @staticmethod
    def _attach_translation(upload, translation):
        if not upload:
            return None
        payload = upload.model_dump()
        if translation:
            payload["translation"] = translation.model_dump(mode="json")
        return payload

    def list_submissions(self) -> list[Application]:
        return self.repo.list(self.db, with_children=True)
    
    def get_submissions_by_student_id(self, student_id: str) -> list[Application]:
        """Get all submissions for a specific student."""
        return self.repo.get_by_student_id(self.db, student_id, with_children=True)

    def create_submission(self, payload: SubmissionCreate, student_id: str | None = None) -> Application:
        """
        Create a new student submission application.
        
        Orchestrates the creation of:
        - The main Application record with personal info and system translations
        - Recognition mappings for each requested TUM module
        - External module records for previous learnings
        - Linkages between external modules and recognition requests
        - Initial message threads, if provided
        
        Args:
            payload: Submission data from the frontend
            student_id: Optional user ID if the student is logged in (FK to users table)
        Performs a single transaction commit at the end to ensure data integrity.
        """
        grading_system_payload = self._attach_translation(
            payload.gradingSystem, payload.gradingSystemTranslation
        )
        credit_system_payload = self._attach_translation(
            payload.creditSystem, payload.creditSystemTranslation
        )

        # Extract matriculation number from personalInfo (always saved)
        matriculation_number = payload.personalInfo.matriculationNo

        application_payload = ApplicationCreate(
            personal_info=payload.personalInfo.model_dump(),
            grade_transcript=payload.gradeTranscript.model_dump()
            if payload.gradeTranscript
            else None,
            grading_system=grading_system_payload,
            credit_system=credit_system_payload,
            additional_notes=payload.additionalNotes,
            student_id=student_id,  # Only set if logged in (FK to users)
            matriculation_number=matriculation_number,  # Always extracted from personalInfo
        )
        application = self.repo.create(self.db, application_payload, commit=False)

        for recognition in payload.recognitions:
            evaluation = recognition.evaluation
            mapping_payload = RecognitionMappingCreate(
                tum_module_id=recognition.tumCourse.id
                or recognition.tumCourse.moduleNo,
                status=recognition.status,
                finalized=recognition.finalized,
                notes=recognition.notes,
                professor_submission=recognition.professorSubmission.model_dump(mode="json")
                if recognition.professorSubmission
                else None,
                evaluation=evaluation.model_dump(mode="json") if evaluation else None,
            )
            recognition_mapping = self.repo.create_recognition_mapping(
                self.db, application.id, mapping_payload, commit=False
            )

            for message in recognition.messages:
                self._add_message(recognition_mapping.id, message)

            for course in recognition.oldCourses:
                module_payload = ExternalModuleCreate(
                    module_name=course.title,
                    module_code=course.moduleNo,
                    credits=course.credits,
                    grade=course.originalGrade,
                    extracted_text=course.documentText,
                    student_notes=course.studentNotes,
                    document_upload=course.documentUpload.model_dump(mode="json")
                    if course.documentUpload
                    else None,
                )
                external_module = self.repo.add_external_module(
                    self.db, application.id, module_payload, commit=False
                )
                mapping_payload = CourseMappingCreate(
                    recognition_mapping_id=recognition_mapping.id,
                    external_module_id=external_module.id,
                )
                self.repo.add_course_mapping(self.db, mapping_payload, commit=False)

        self.db.commit()
        refreshed = self.repo.get(self.db, application.id, with_children=True)
        if refreshed is None:
            raise SubmissionNotFoundError
        return refreshed

    def update_recognition(
        self,
        submission_id: int,
        recognition_id: int,
        payload: RecognitionUpdate,
    ) -> Application:
        """
        Update a specific recognition mapping within a submission.
        
        Used by professors and admins to update recognition status, add evaluations,
        attach notes, or append messages to the recognition thread.
        
        Args:
            submission_id: ID of the parent application
            recognition_id: ID of the recognition mapping to update
            payload: Update data including status, notes, evaluation, and optional message
            
        Returns:
            The refreshed Application with all child relationships loaded
            
        Raises:
            SubmissionNotFoundError: If the submission doesn't exist
            RecognitionNotFoundError: If the recognition mapping doesn't exist
        """
        if self.repo.get(self.db, submission_id) is None:
            raise SubmissionNotFoundError

        evaluation = payload.evaluation
        update_payload = RecognitionMappingUpdate(
            status=payload.status,
            finalized=payload.finalized,
            notes=payload.notes,
            professor_submission=payload.professorSubmission.model_dump(mode="json")
            if payload.professorSubmission
            else None,
            evaluation=evaluation.model_dump(mode="json") if evaluation else None,
        )

        try:
            self.repo.update_recognition_mapping(
                self.db, submission_id, recognition_id, update_payload, commit=False
            )
        except ValueError as exc:
            raise RecognitionNotFoundError from exc

        if payload.message:
            self._add_message(recognition_id, payload.message)

        self.db.commit()
        refreshed = self.repo.get(self.db, submission_id, with_children=True)
        if refreshed is None:
            raise SubmissionNotFoundError
        return refreshed

    def _add_message(self, recognition_id: int, message: MessageEntry) -> None:
        """
        Add a message to a recognition mapping's message thread.
        
        Internal helper method that converts MessageEntry to repository DTO
        and persists it without committing (caller handles transaction).
        
        Args:
            recognition_id: ID of the recognition mapping
            message: Message data including sender, text, and optional attachments
        """
        attachments = (
            [attachment.model_dump() for attachment in message.attachments]
            if message.attachments
            else None
        )
        payload = RecognitionMappingMessageCreate(
            sender=message.sender,
            text=message.text,
            created_at=message.createdAt,
            attachments=attachments,
        )
        self.repo.add_message(self.db, recognition_id, payload, commit=False)
