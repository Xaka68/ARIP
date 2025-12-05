from uuid import UUID

from app.repositories.submissions import SubmissionRepository
from app.api_dto.submission_schema import RecognitionUpdate, SubmissionCreate
from app.services.exceptions import RecognitionNotFoundError, SubmissionNotFoundError


class SubmissionService:
    """Business logic for submissions and recognition updates."""

    def __init__(self, db):
        self.repo = SubmissionRepository(db)

    def list_submissions(self):
        return self.repo.list()

    def create_submission(self, payload: SubmissionCreate):
        return self.repo.create(
            personal_info=payload.personalInfo.model_dump(),
            recognitions=[rec.model_dump() for rec in payload.recognitions],
        )

    def update_recognition(
        self,
        submission_id: UUID,
        recognition_id: str,
        payload: RecognitionUpdate,
    ):
        record = self.repo.get(submission_id)
        if record is None:
            raise SubmissionNotFoundError

        recognitions = record.recognitions or []
        updated = False
        for rec in recognitions:
            if rec.get("id") == recognition_id:
                if payload.status is not None:
                    rec["status"] = payload.status
                if payload.notes is not None:
                    rec["notes"] = payload.notes
                if payload.analysis is not None:
                    rec["analysis"] = payload.analysis.model_dump()
                updated = True
                break

        if not updated:
            raise RecognitionNotFoundError

        record.recognitions = recognitions
        return self.repo.save(record)
