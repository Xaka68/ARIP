from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status


router = APIRouter(prefix="/submissions", tags=["submissions"])

@router.post("", response_model=SubmissionRead, status_code=status.HTTP_201_CREATED)
def create_submission(
    payload: SubmissionCreate,
    service: SubmissionService = Depends(get_submission_service),
) -> SubmissionRead:
    record = service.create_submission(payload)
    return _serialize(record)