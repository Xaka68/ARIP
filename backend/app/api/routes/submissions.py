from typing import List

from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps import get_submission_service
from app.api.schemas.submission_dto import RecognitionUpdate, SubmissionCreate, SubmissionRead
from app.api.serializers.submissions import serialize_submission
from app.services.application_submission_service import SubmissionService
from app.services.exceptions import RecognitionNotFoundError, SubmissionNotFoundError

router = APIRouter(prefix="/submissions", tags=["submissions"])


@router.get("", response_model=List[SubmissionRead])
def list_submissions(
    service: SubmissionService = Depends(get_submission_service),
) -> List[SubmissionRead]:
    return [serialize_submission(sub) for sub in service.list_submissions()]


@router.post("", response_model=SubmissionRead, status_code=status.HTTP_201_CREATED)
def create_submission(
    payload: SubmissionCreate,
    service: SubmissionService = Depends(get_submission_service),
) -> SubmissionRead:
    record = service.create_submission(payload)
    return serialize_submission(record)


@router.patch(
    "/{submission_id}/recognitions/{recognition_id}",
    response_model=SubmissionRead,
)
def update_recognition(
    submission_id: int,
    recognition_id: int,
    payload: RecognitionUpdate,
    service: SubmissionService = Depends(get_submission_service),
) -> SubmissionRead:
    try:
        record = service.update_recognition(submission_id, recognition_id, payload)
        return serialize_submission(record)
    except SubmissionNotFoundError:
        raise HTTPException(status_code=404, detail="Submission not found.") from None
    except RecognitionNotFoundError:
        raise HTTPException(
            status_code=404, detail="Recognition entry not found."
        ) from None
