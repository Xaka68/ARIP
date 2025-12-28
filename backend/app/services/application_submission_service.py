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

    def create_submission(self, payload: SubmissionCreate) -> Application:
        grading_system_payload = self._attach_translation(
            payload.gradingSystem, payload.gradingSystemTranslation
        )
        credit_system_payload = self._attach_translation(
            payload.creditSystem, payload.creditSystemTranslation
        )

        application_payload = ApplicationCreate(
            personal_info=payload.personalInfo.model_dump(),
            grade_transcript=payload.gradeTranscript.model_dump()
            if payload.gradeTranscript
            else None,
            grading_system=grading_system_payload,
            credit_system=credit_system_payload,
            additional_notes=payload.additionalNotes,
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
