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
def list_submissions(db: Session = Depends(get_db)) -> List[SubmissionRead]:
    subs = (
        db.query(Submission)
        .order_by(Submission.submitted_at.desc())
        .all()
    )
    return [_serialize(sub) for sub in subs]


@router.post("", response_model=SubmissionRead, status_code=status.HTTP_201_CREATED)
def create_submission(
    payload: SubmissionCreate, db: Session = Depends(get_db)
) -> SubmissionRead:
    try:
        record = Submission(
            personal_info=payload.personalInfo.model_dump(),
            recognitions=[rec.model_dump(mode="json") for rec in payload.recognitions],
            grade_transcript=payload.gradeTranscript.model_dump(),
            grading_system=payload.gradingSystem.model_dump(),
            credit_system=payload.creditSystem.model_dump(),
            additional_notes=payload.additionalNotes,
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
            if payload.studentMessage is not None:
                rec["studentMessage"] = payload.studentMessage
            if payload.professorRequestMessage is not None:
                rec["professorRequestMessage"] = payload.professorRequestMessage
            if payload.professorSubmission is not None:
                rec["professorSubmission"] = payload.professorSubmission.model_dump(mode="json")
            if payload.additionalDocuments is not None:
                rec["additionalDocuments"] = [doc.model_dump() for doc in payload.additionalDocuments]
            if payload.studentResponse is not None:
                responses = rec.get("studentResponses") or []
                responses.append(payload.studentResponse)
                rec["studentResponses"] = responses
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
