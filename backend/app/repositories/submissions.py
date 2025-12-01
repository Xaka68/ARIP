from typing import List, Optional
from uuid import UUID

from sqlalchemy.orm import Session
from sqlalchemy.orm.attributes import flag_modified

from app.db.models import Submission


class SubmissionRepository:
    """Data access layer for submissions."""

    def __init__(self, db: Session):
        self.db = db

    def list(self) -> List[Submission]:
        return (
            self.db.query(Submission)
            .order_by(Submission.submitted_at.desc())
            .all()
        )

    def get(self, submission_id: UUID) -> Optional[Submission]:
        return (
            self.db.query(Submission)
            .filter(Submission.id == submission_id)
            .first()
        )

    def create(self, *, personal_info: dict, recognitions: list) -> Submission:
        record = Submission(
            personal_info=personal_info,
            recognitions=recognitions,
        )
        self.db.add(record)
        self.db.commit()
        self.db.refresh(record)
        return record

    def save(self, record: Submission) -> Submission:
        """Persist changes to an existing submission."""
        self.db.add(record)
        flag_modified(record, "recognitions")
        self.db.commit()
        self.db.refresh(record)
        return record
