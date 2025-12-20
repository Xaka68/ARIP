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
        UniqueConstraint("matriculation_number", name="uq_users_matriculation_number"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    first_name: Mapped[str] = mapped_column(Text, nullable=False)
    last_name: Mapped[str] = mapped_column(Text, nullable=False)
    email: Mapped[str] = mapped_column(Text, nullable=False)
    password_hash: Mapped[str] = mapped_column(Text, nullable=False)
    role: Mapped[str] = mapped_column(String(32), nullable=False)
    matriculation_number: Mapped[str | None] = mapped_column(Text)
    is_active: Mapped[bool] = mapped_column(
        Boolean, server_default=text("true"), nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    applications: Mapped[list["Application"]] = relationship(back_populates="student")


class Application(Base):
    """Recognition application submitted by a student. Contains uploaded documents."""

    __tablename__ = "applications"
    __table_args__ = (
        CheckConstraint(
            "status IN ('draft','submitted','under_review','completed')",
            name="ck_applications_status",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, server_default="draft")
    grade_transcript: Mapped[str] = mapped_column(Text, nullable=False)
    grading_system: Mapped[str] = mapped_column(Text, nullable=False)
    credit_system: Mapped[str] = mapped_column(Text, nullable=False)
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
    description_of_examination_method: Mapped[str | None] = mapped_column(Text)
    repeat_examination: Mapped[str | None] = mapped_column(Text)
    prerequisites: Mapped[str | None] = mapped_column(Text)
    content: Mapped[str | None] = mapped_column(Text)
    intended_learning_outcomes: Mapped[str | None] = mapped_column(Text)
    teaching_and_learning_methods: Mapped[str | None] = mapped_column(Text)
    media: Mapped[str | None] = mapped_column(Text)
    reading_list: Mapped[str | None] = mapped_column(Text)
    courses: Mapped[str | None] = mapped_column(Text)
    responsible_for_module: Mapped[str | None] = mapped_column(Text)

    course_mappings: Mapped[list["CourseMapping"]] = relationship(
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
    grade: Mapped[str | None] = mapped_column(Text)
    extracted_description: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    optional_notes: Mapped[str | None] = mapped_column(Text)
    file_name: Mapped[str] = mapped_column(String(255), nullable=False)
    file_data: Mapped[str] = mapped_column(Text, nullable=False)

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
            "decision IN ('pending','accepted','rejected')",
            name="ck_recognition_mappings_decision",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    application_id: Mapped[int] = mapped_column(
        ForeignKey("applications.id", ondelete="CASCADE"), nullable=False
    )
    ai_similarity_score: Mapped[Decimal | None] = mapped_column(Numeric)
    ai_summary: Mapped[str | None] = mapped_column(Text)
    reviewer_comment: Mapped[str | None] = mapped_column(Text)
    decision: Mapped[str] = mapped_column(
        String(20), server_default="pending", nullable=False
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
    application : Mapped["Application"] = relationship(back_populates="recognition_mappings")




class CourseMapping(Base):
    """Associates an external module to a TUM module; shares PK with recognition mapping."""

    __tablename__ = "course_mappings"

    mapping_id: Mapped[int] = mapped_column(
        ForeignKey("recognition_mappings.id", ondelete="CASCADE"), primary_key=True
    )
    external_module_id: Mapped[int] = mapped_column(
        ForeignKey("external_modules.id", ondelete="CASCADE"), nullable=False
    )
    tum_module_id: Mapped[str] = mapped_column(
        ForeignKey("tum_modules.module_id", ondelete="CASCADE"), nullable=False
    )

    recognition_mapping: Mapped[RecognitionMapping] = relationship(back_populates="course_mapping")
    external_module: Mapped[ExternalModule] = relationship(
        back_populates="course_mappings"
    )
    tum_module: Mapped[TumModule] = relationship(back_populates="course_mappings")
