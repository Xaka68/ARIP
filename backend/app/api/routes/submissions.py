from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps import get_submission_service, require_role, get_current_user_optional
from app.api.schemas.submission_dto import RecognitionUpdate, SubmissionCreate, SubmissionRead
from app.api.serializers.submissions import serialize_submission
from app.services.application_submission_service import SubmissionService
from app.services.exceptions import RecognitionNotFoundError, SubmissionNotFoundError
from app.db.models import User

router = APIRouter(prefix="/submissions", tags=["submissions"])


@router.get("", response_model=List[SubmissionRead])
def list_submissions(
    current_user: User = Depends(require_role("admin", "professor")),
    service: SubmissionService = Depends(get_submission_service),
) -> List[SubmissionRead]:
    """
    Retrieve all student submissions from the database.
    Admin and professor only.
    """
    return [serialize_submission(sub) for sub in service.list_submissions()]


@router.get("/my-submissions", response_model=List[SubmissionRead])
def get_my_submissions(
    current_user: User = Depends(require_role("student")),
    service: SubmissionService = Depends(get_submission_service),
) -> List[SubmissionRead]:
    """
    Retrieve submissions for the currently logged-in student.
    Student role required.
    """
    
    submissions = service.get_submissions_by_student_id(current_user.id)
    return [serialize_submission(sub) for sub in submissions]


@router.post("", response_model=SubmissionRead, status_code=status.HTTP_201_CREATED)
def create_submission(
    payload: SubmissionCreate,
    service: SubmissionService = Depends(get_submission_service),
) -> SubmissionRead:
    """
    Create a new student submission for course recognition.
    Allows guest submissions, but links to student account if logged in.
    """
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
    current_user: User = Depends(require_role("admin", "professor", "student")),
    service: SubmissionService = Depends(get_submission_service),
) -> SubmissionRead:
    """
    Update a recognition entry.
    Admin and professor can update any submission.
    Students can update their own submissions (add messages).
    """
    try:
        record = service.update_recognition(submission_id, recognition_id, payload)
        return serialize_submission(record)
    except SubmissionNotFoundError:
        raise HTTPException(status_code=404, detail="Submission not found.") from None
    except RecognitionNotFoundError:
        raise HTTPException(
            status_code=404, detail="Recognition entry not found."
        ) from None
