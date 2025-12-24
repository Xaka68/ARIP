from __future__ import annotations

from datetime import datetime
from decimal import Decimal
from typing import Any

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class User(Base):
    """Auth/account entity shared across roles; stores student matriculation when applicable."""

    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint(
            "role IN ('student','admin','professor')", name="ck_users_role"
        ),
        UniqueConstraint("email", name="uq_users_email"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    first_name: Mapped[str] = mapped_column(Text, nullable=False)
    last_name: Mapped[str] = mapped_column(Text, nullable=False)
    email: Mapped[str] = mapped_column(Text, nullable=False)
    password_hash: Mapped[str] = mapped_column(Text, nullable=False)
    role: Mapped[str] = mapped_column(String(32), nullable=False)
    is_active: Mapped[bool] = mapped_column(
        Boolean, server_default=text("true"), nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    student_profile: Mapped["Student"] = relationship(
        back_populates="user", uselist=False
    )
    applications: Mapped[list["Application"]] = relationship(back_populates="student")


class Student(Base):
    """Student profile extending a User with matriculation number."""

    __tablename__ = "students"
    __table_args__ = (
        UniqueConstraint(
            "matriculation_number", name="uq_students_matriculation_number"
        ),
    )

    student_id: Mapped[int] = mapped_column(ForeignKey("users.id"), primary_key=True)
    matriculation_number: Mapped[str] = mapped_column(Text, nullable=False)
    user: Mapped[User] = relationship(back_populates="student_profile")


class Application(Base):
    """Recognition application submitted by a student. Contains uploaded documents."""

    __tablename__ = "applications"

    id: Mapped[int] = mapped_column(primary_key=True)
    student_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    personal_info: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False)
    grade_transcript: Mapped[dict[str, Any] | None] = mapped_column(JSON)
    grading_system: Mapped[dict[str, Any] | None] = mapped_column(JSON)
    credit_system: Mapped[dict[str, Any] | None] = mapped_column(JSON)
    additional_notes: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    student: Mapped[User] = relationship(back_populates="applications")
    recognition_mappings : Mapped[list["RecognitionMapping"]] = relationship(
        back_populates="application", passive_deletes=True,
        cascade="all, delete-orphan",
    )
    external_modules: Mapped[list["ExternalModule"]] = relationship(
        back_populates="application",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    document_data: Mapped["ApplicationDocument"] = relationship(
        back_populates="application",
        uselist=False,
        cascade="all, delete-orphan",
        passive_deletes=True,
    )

class ApplicationDocument(Base):
    """Stores application file contents separately from application metadata."""

    __tablename__ = "application_documents"

    application_id: Mapped[int] = mapped_column(
        ForeignKey("applications.id", ondelete="CASCADE"), primary_key=True
    )
    grade_transcript_data: Mapped[str] = mapped_column(Text, nullable=False)
    grading_system_data: Mapped[str] = mapped_column(Text, nullable=False)
    credit_system_data: Mapped[str] = mapped_column(Text, nullable=False)

    application: Mapped[Application] = relationship(back_populates="document_data")


class TumModule(Base):
    """Canonical TUM module catalog entry used for mapping decisions."""

    __tablename__ = "tum_modules"

    module_id: Mapped[str] = mapped_column(String(50), primary_key=True)
    title_en: Mapped[str | None] = mapped_column(Text)
    title_de: Mapped[str | None] = mapped_column(Text)
    credits: Mapped[Decimal | None] = mapped_column(Numeric)
    level: Mapped[str | None] = mapped_column(Text)
    total_hours: Mapped[int | None] = mapped_column(Integer)
    module_area: Mapped[str | None] = mapped_column(Text)
    professor_name: Mapped[str | None] = mapped_column(Text)
    description_of_examination_method: Mapped[str | None] = mapped_column(Text)
    repeat_examination: Mapped[str | None] = mapped_column(Text)
    prerequisites: Mapped[str | None] = mapped_column(Text)
    content: Mapped[str | None] = mapped_column(Text)
    intended_learning_outcomes: Mapped[str | None] = mapped_column(Text)
    teaching_and_learning_methods: Mapped[str | None] = mapped_column(Text)
    media: Mapped[str | None] = mapped_column(Text)
    reading_list: Mapped[str | None] = mapped_column(Text)
    courses: Mapped[str | None] = mapped_column(Text)

    recognition_mappings: Mapped[list["RecognitionMapping"]] = relationship(
        back_populates="tum_module", passive_deletes=True
    )


class ExternalModule(Base):
    """Module from a previous university attached to an application."""

    __tablename__ = "external_modules"

    id: Mapped[int] = mapped_column(primary_key=True)
    application_id: Mapped[int] = mapped_column(
        ForeignKey("applications.id", ondelete="CASCADE"), nullable=False
    )
    module_code: Mapped[str | None] = mapped_column(Text)
    module_name: Mapped[str] = mapped_column(Text, nullable=False)
    credits: Mapped[str | None] = mapped_column(Text)
    grade: Mapped[str | None] = mapped_column(Text)
    extracted_text: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    student_notes: Mapped[str | None] = mapped_column(Text)
    document_upload: Mapped[dict[str, Any] | None] = mapped_column(JSON)

    application: Mapped["Application"] = relationship(back_populates="external_modules")
    course_mappings: Mapped[list["CourseMapping"]] = relationship(
        back_populates="external_module",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class RecognitionMapping(Base):
    """AI/professor recognition mapping associated one-to-many with course mappings."""

    __tablename__ = "recognition_mappings"
    __table_args__ = (
        CheckConstraint(
            "status IN ('Submitted','In Review','Needs Info','Accepted','Rejected')",
            name="ck_recognition_mappings_status",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    application_id: Mapped[int] = mapped_column(
        ForeignKey("applications.id", ondelete="CASCADE"), nullable=False
    )
    tum_module_id: Mapped[str] = mapped_column(
        ForeignKey("tum_modules.module_id", ondelete="CASCADE"), nullable=False
    )
    status: Mapped[str] = mapped_column(
        String(32), nullable=False, server_default="Submitted"
    )
    finalized: Mapped[bool] = mapped_column(
        Boolean, server_default=text("false"), nullable=False
    )
    notes: Mapped[str | None] = mapped_column(Text)
    professor_submission: Mapped[dict[str, Any] | None] = mapped_column(JSON)
    evaluation: Mapped[dict[str, Any] | None] = mapped_column(
        JSON,
        nullable=True,
        comment="AI-generated evaluation (match probability, recommendation, gap & workload analysis)",
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    course_mappings : Mapped[list["CourseMapping"]] = relationship(
        back_populates="recognition_mapping", passive_deletes=True, cascade="all, delete-orphan"
    )
    messages: Mapped[list["RecognitionMappingMessage"]] = relationship(
        back_populates="recognition_mapping",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="RecognitionMappingMessage.created_at",
    )
    application : Mapped["Application"] = relationship(back_populates="recognition_mappings")
    tum_module: Mapped["TumModule"] = relationship(back_populates="recognition_mappings")




class CourseMapping(Base):
    """Associates external modules to a recognition mapping group."""

    __tablename__ = "course_mappings"

    id: Mapped[int] = mapped_column(primary_key=True)
    recognition_mapping_id: Mapped[int] = mapped_column(
        ForeignKey("recognition_mappings.id", ondelete="CASCADE"), nullable=False
    )
    external_module_id: Mapped[int] = mapped_column(
        ForeignKey("external_modules.id", ondelete="CASCADE"), nullable=False
    )

    recognition_mapping: Mapped[RecognitionMapping] = relationship(back_populates="course_mappings")
    external_module: Mapped[ExternalModule] = relationship(
        back_populates="course_mappings"
    )


class RecognitionMappingMessage(Base):
    """Message thread entries attached to a recognition mapping."""

    __tablename__ = "recognition_mapping_messages"
    __table_args__ = (
        CheckConstraint(
            "sender IN ('student','admin','professor')",
            name="ck_recognition_mapping_messages_sender",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    recognition_mapping_id: Mapped[int] = mapped_column(
        ForeignKey("recognition_mappings.id", ondelete="CASCADE"), nullable=False
    )
    sender: Mapped[str] = mapped_column(String(32), nullable=False)
    text: Mapped[str] = mapped_column(Text, nullable=False)
    attachments: Mapped[list[dict[str, Any]] | None] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    recognition_mapping: Mapped["RecognitionMapping"] = relationship(
        back_populates="messages"
    )
