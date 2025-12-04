from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps import get_submission_service
from app.db.models import Submission
from app.schemas.submission_schema import (
    RecognitionUpdate,
    SubmissionCreate,
    SubmissionRead,
)
from app.services.exceptions import RecognitionNotFoundError, SubmissionNotFoundError
from app.services.submission_service import SubmissionService

router = APIRouter(prefix="/submissions", tags=["submissions"])


def _serialize(submission: Submission) -> SubmissionRead:
    fallback_doc = {"fileName": "", "fileBase64": ""}
    return SubmissionRead(
        id=submission.id,
        personalInfo=submission.personal_info,
        recognitions=submission.recognitions,
        gradeTranscript=submission.grade_transcript or fallback_doc,
        gradingSystem=submission.grading_system or fallback_doc,
        creditSystem=submission.credit_system or fallback_doc,
        additionalNotes=submission.additional_notes,
        submittedAt=submission.submitted_at,
        updatedAt=submission.updated_at,
    )


@router.get("", response_model=List[SubmissionRead])
def list_submissions(
    service: SubmissionService = Depends(get_submission_service),
) -> List[SubmissionRead]:
    return [_serialize(sub) for sub in service.list_submissions()]


@router.post("", response_model=SubmissionRead, status_code=status.HTTP_201_CREATED)
def create_submission(
    payload: SubmissionCreate,
    service: SubmissionService = Depends(get_submission_service),
) -> SubmissionRead:
    record = service.create_submission(payload)
    return _serialize(record)


@router.patch(
    "/{submission_id}/recognitions/{recognition_id}",
    response_model=SubmissionRead,
)
def update_recognition(
    submission_id: UUID,
    recognition_id: str,
    payload: RecognitionUpdate,
    service: SubmissionService = Depends(get_submission_service),
) -> SubmissionRead:
    try:
        record = service.update_recognition(submission_id, recognition_id, payload)
        return _serialize(record)
    except SubmissionNotFoundError:
        raise HTTPException(status_code=404, detail="Submission not found.") from None
    except RecognitionNotFoundError:
        raise HTTPException(
            status_code=404, detail="Recognition entry not found."
        ) from None
