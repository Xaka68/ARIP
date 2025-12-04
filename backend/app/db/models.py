import uuid
from datetime import datetime

from sqlalchemy import JSON, Column, DateTime, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID

from app.db.base import Base


class Module(Base):
    __tablename__ = "modules"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    module_no = Column(String(32), unique=True, index=True, nullable=False)
    title = Column(String(255), nullable=False)
    credits = Column(Integer, nullable=False)
    description = Column(Text, nullable=False)
    professor_name = Column(String(255), nullable=True)
    professor_id = Column(String(64), nullable=True)


class Submission(Base):
    __tablename__ = "submissions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    personal_info = Column(JSON, nullable=False)
    recognitions = Column(JSON, nullable=False)
    grade_transcript = Column(JSON, nullable=True)
    grading_system = Column(JSON, nullable=True)
    credit_system = Column(JSON, nullable=True)
    additional_notes = Column(Text, nullable=True)
    submitted_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at = Column(
        DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow
    )

