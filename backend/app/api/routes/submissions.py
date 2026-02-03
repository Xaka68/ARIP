from typing import List, Optional
import logging

from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps import get_submission_service, require_role, get_current_user_optional, get_professor_map
from app.api.schemas.submission_dto import RecognitionUpdate, SubmissionCreate, SubmissionRead
from app.api.serializers.submissions import serialize_submission
from app.services.application_submission_service import SubmissionService
from app.services.exceptions import RecognitionNotFoundError, SubmissionNotFoundError
from app.db.models import User

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/submissions", tags=["submissions"])


# --- Routes ---

@router.get("", response_model=List[SubmissionRead])
def list_submissions(
    current_user: User = Depends(require_role("admin", "professor")),
    service: SubmissionService = Depends(get_submission_service),
    prof_map: dict[str, str] = Depends(get_professor_map),
) -> List[SubmissionRead]:
    """
    Retrieve all student submissions from the database.
    Admin and professor only.
    """
    return [serialize_submission(sub, prof_map) for sub in service.list_submissions()]


@router.get("/my-submissions", response_model=List[SubmissionRead])
def get_my_submissions(
    current_user: User = Depends(require_role("student")),
    service: SubmissionService = Depends(get_submission_service),
    prof_map: dict[str, str] = Depends(get_professor_map),
) -> List[SubmissionRead]:
    """
    Retrieve submissions for the currently logged-in student.
    Student role required.
    """
    submissions = service.get_submissions_by_student_id(current_user.id)
    return [serialize_submission(sub, prof_map) for sub in submissions]


@router.post("", response_model=SubmissionRead, status_code=status.HTTP_201_CREATED)
def create_submission(
    payload: SubmissionCreate,
    current_user: User | None = Depends(get_current_user_optional),
    service: SubmissionService = Depends(get_submission_service),
    prof_map: dict[str, str] = Depends(get_professor_map),
) -> SubmissionRead:
    """
    Create a new student submission for course recognition.
    Allows guest submissions, but links to student account if logged in.
    """
    # Only link to user account if logged in as a student
    student_id = current_user.id if current_user and current_user.role == "student" else None
    record = service.create_submission(payload, student_id=student_id)
    return serialize_submission(record, prof_map)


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
    prof_map: dict[str, str] = Depends(get_professor_map),
) -> SubmissionRead:
    """
    Update a recognition entry.
    Admin and professor can update any submission.
    Students can update their own submissions (add messages).
    """
    logger.info(f"Updating recognition {recognition_id} in submission {submission_id}")
    logger.info(f"Payload: status={payload.status}, message={payload.message}, professorSubmission={payload.professorSubmission}")
    try:
        record = service.update_recognition(submission_id, recognition_id, payload)
        return serialize_submission(record, prof_map)
    except SubmissionNotFoundError:
        raise HTTPException(status_code=404, detail="Submission not found.") from None
    except RecognitionNotFoundError:
        raise HTTPException(
            status_code=404, detail="Recognition entry not found."
        ) from None


