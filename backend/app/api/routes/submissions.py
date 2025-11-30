from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.orm.attributes import flag_modified

from app.db.models import Submission
from app.db.session import get_db
from app.schemas.submission_schema import (
    RecognitionUpdate,
    SubmissionCreate,
    SubmissionRead,
)

router = APIRouter(prefix="/submissions", tags=["submissions"])


def _serialize(submission: Submission) -> SubmissionRead:
    return SubmissionRead(
        id=submission.id,
        personalInfo=_normalize_personal_info(submission.personal_info),
        recognitions=submission.recognitions,
        submittedAt=submission.submitted_at,
        updatedAt=submission.updated_at,
    )


@router.get("", response_model=List[SubmissionRead])
def list_submissions(db: Session = Depends(get_db)) -> List[SubmissionRead]:
    subs = (
        db.query(Submission)
        .order_by(Submission.submitted_at.desc())
        .all()
    )
    return [_serialize(sub) for sub in subs]


def _normalize_personal_info(personal_info: dict) -> dict:
    """Ensure personal info has first/last names, handling legacy full-name payloads."""
    normalized = dict(personal_info or {})
    if "firstNames" not in normalized and "name" in normalized:
        legacy_name = normalized.get("name", "").strip()
        parts = legacy_name.split()
        if len(parts) > 1:
            normalized["firstNames"] = " ".join(parts[:-1])
            normalized["lastNames"] = parts[-1]
        else:
            normalized["firstNames"] = legacy_name
            normalized["lastNames"] = ""
    normalized.setdefault("firstNames", "")
    normalized.setdefault("lastNames", "")
    return normalized


@router.post("", response_model=SubmissionRead, status_code=status.HTTP_201_CREATED)
def create_submission(
    payload: SubmissionCreate, db: Session = Depends(get_db)
) -> SubmissionRead:
    try:
        record = Submission(
            personal_info=payload.personalInfo.model_dump(),
            recognitions=[rec.model_dump() for rec in payload.recognitions],
        )
        db.add(record)
        db.commit()
        db.refresh(record)
        return _serialize(record)
    except Exception as e:
        import traceback
        print(f"Error creating submission: {e}")
        print(traceback.format_exc())
        raise


@router.patch(
    "/{submission_id}/recognitions/{recognition_id}",
    response_model=SubmissionRead,
)
def update_recognition(
    submission_id: UUID,
    recognition_id: str,
    payload: RecognitionUpdate,
    db: Session = Depends(get_db),
) -> SubmissionRead:
    record = db.query(Submission).filter(Submission.id == submission_id).first()
    if record is None:
        raise HTTPException(status_code=404, detail="Submission not found.")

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
        raise HTTPException(status_code=404, detail="Recognition entry not found.")

    record.recognitions = recognitions
    flag_modified(record, "recognitions")  # Tell SQLAlchemy the JSON field changed
    db.add(record)
    db.commit()
    db.refresh(record)
    return _serialize(record)
