from __future__ import annotations

from dataclasses import asdict, dataclass
from decimal import Decimal
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.db.models import (
    Application,
    CourseMapping,
    ExternalModule,
    FeedbackMapping,
)

JSONDict = dict[str, Any]


def _non_null_dict(payload: Any) -> dict[str, Any]:
    """Convert a dataclass to a dict, dropping None values."""

    return {key: value for key, value in asdict(payload).items() if value is not None}


# Application payloads
@dataclass
class ApplicationCreate:
    student_id: int
    grade_transcript: JSONDict
    grading_system: JSONDict
    credit_system: JSONDict
    status: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return _non_null_dict(self)


@dataclass
class ApplicationUpdate:
    status: str | None = None
    grade_transcript: JSONDict | None = None
    grading_system: JSONDict | None = None
    credit_system: JSONDict | None = None

    def to_dict(self) -> dict[str, Any]:
        return _non_null_dict(self)


# External module payloads
@dataclass
class ExternalModuleCreate:
    module_name: str
    module_description: JSONDict
    module_code: str | None = None
    grade: str | None = None
    extracted_description: str | None = None
    optional_notes: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return _non_null_dict(self)


@dataclass
class ExternalModuleUpdate:
    module_name: str | None = None
    module_code: str | None = None
    grade: str | None = None
    extracted_description: str | None = None
    optional_notes: str | None = None
    module_description: JSONDict | None = None

    def to_dict(self) -> dict[str, Any]:
        return _non_null_dict(self)


# Feedback payloads
@dataclass
class FeedbackCreate:
    ai_similarity_score: Decimal | None = None
    ai_summary: str | None = None
    reviewer_comment: str | None = None
    decision: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return _non_null_dict(self)


@dataclass
class FeedbackUpdate:
    ai_similarity_score: Decimal | None = None
    ai_summary: str | None = None
    reviewer_comment: str | None = None
    decision: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return _non_null_dict(self)


# Course mapping payloads
@dataclass
class CourseMappingUpdate:
    external_module_id: int | None = None
    tum_module_id: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return _non_null_dict(self)


class ApplicationAggregateRepository:
    """
    Aggregate-root repository managing Applications and their children:
    ExternalModule, CourseMapping, and FeedbackMapping.
    """

    ############################################  --- Helpers --- ############################################
    def _finalize(self, session: Session, obj: Any, commit: bool) -> Any:
        if commit:
            session.commit()
        else:
            session.flush()
        session.refresh(obj)
        return obj

    def _get_application(self, session: Session, application_id: int) -> Application:
        application = session.get(Application, application_id)
        if application is None:
            raise ValueError(f"Application {application_id} not found")
        return application

    def _get_external_module(
        self, session: Session, application_id: int, module_id: int
    ) -> ExternalModule:
        stmt = (
            select(ExternalModule)
            .where(
                ExternalModule.id == module_id,
                ExternalModule.application_id == application_id,
            )
        )
        module = session.execute(stmt).scalar_one_or_none()
        if module is None:
            raise ValueError(
                f"ExternalModule {module_id} not found for Application {application_id}"
            )
        return module

    def _get_course_mapping(
        self, session: Session, application_id: int, mapping_id: int
    ) -> CourseMapping:
        stmt = (
            select(CourseMapping)
            .join(ExternalModule)
            .where(
                CourseMapping.mapping_id == mapping_id,
                ExternalModule.application_id == application_id,
            )
        )
        mapping = session.execute(stmt).scalar_one_or_none()
        if mapping is None:
            raise ValueError(
                f"CourseMapping {mapping_id} not found for Application {application_id}"
            )
        return mapping

    def _get_feedback(
        self, session: Session, application_id: int, feedback_id: int
    ) -> FeedbackMapping:
        stmt = (
            select(FeedbackMapping)
            .join(CourseMapping, FeedbackMapping.id == CourseMapping.mapping_id)
            .join(ExternalModule)
            .where(
                FeedbackMapping.id == feedback_id,
                ExternalModule.application_id == application_id,
            )
        )
        feedback = session.execute(stmt).scalar_one_or_none()
        if feedback is None:
            raise ValueError(
                f"FeedbackMapping {feedback_id} not found for Application {application_id}"
            )
        return feedback

    def _add_mapping(
        self, session: Session, application_id: int, external_module_id: int, tum_module_id: str, feedback_mapping_id: int, commit: bool = True,
    ) -> CourseMapping:
        module = self._get_external_module(session, application_id, external_module_id)
        mapping = CourseMapping(
            external_module_id=module.id,
            tum_module_id=tum_module_id,
            mapping_id=feedback_mapping_id
        )
        session.add(mapping)
        return self._finalize(session, mapping, commit)
    
    def _create_new_feedback_mapping(
        self, session: Session, feedback_payload: FeedbackCreate, commit: bool = True,
    ) -> FeedbackMapping:
        feedback = FeedbackMapping(**feedback_payload.to_dict())
        session.add(feedback)
        return self._finalize(session, feedback, commit)

    ##################################### --- Application CRUD --- #####################################
    def get(
        self, session: Session, application_id: int, with_children: bool = False
    ) -> Application | None:
        stmt = select(Application).where(Application.id == application_id)
        if with_children:
            stmt = stmt.options(
                joinedload(Application.external_modules)
                .joinedload(ExternalModule.course_mappings)
                .joinedload(CourseMapping.feedback)
            )
        return session.execute(stmt).scalar_one_or_none()

    def list(
        self, session: Session, offset: int = 0, limit: int = 100, with_children: bool = False
    ) -> list[Application]:
        stmt = select(Application).offset(offset).limit(limit)
        if with_children:
            stmt = stmt.options(
                joinedload(Application.external_modules)
                .joinedload(ExternalModule.course_mappings)
                .joinedload(CourseMapping.feedback)
            )
        result = session.execute(stmt)
        return list(result.scalars())

    def create(
        self, session: Session, payload: ApplicationCreate, commit: bool = True
    ) -> Application:
        application = Application(**payload.to_dict())
        session.add(application)
        return self._finalize(session, application, commit)

    def update(
        self,
        session: Session,
        application_id: int,
        payload: ApplicationUpdate,
        commit: bool = True,
    ) -> Application:
        application = self._get_application(session, application_id)
        for key, value in payload.to_dict().items():
            setattr(application, key, value)
        return self._finalize(session, application, commit)

    def delete(self, session: Session, application_id: int, commit: bool = True) -> None:
        application = self._get_application(session, application_id)
        session.delete(application)
        if commit:
            session.commit()
        else:
            session.flush()

    ##################################### --- ExternalModule CRUD within Application --- #####################################
    def add_external_module(
        self, session: Session, application_id: int, payload: ExternalModuleCreate, commit: bool = True,
    ) -> ExternalModule:
        self._get_application(session, application_id)
        module = ExternalModule(application_id=application_id, **payload.to_dict())
        session.add(module)
        return self._finalize(session, module, commit)

    def get_external_module(self, session: Session, application_id: int, module_id: int):
        return self._get_external_module(session, application_id, module_id)

    def update_external_module( 
        self, session: Session, application_id: int, module_id: int, payload: ExternalModuleUpdate, commit: bool = True,
    ) -> ExternalModule:
        module = self._get_external_module(session, application_id, module_id)
        for key, value in payload.to_dict().items():
            setattr(module, key, value)
        return self._finalize(session, module, commit)

    def delete_external_module(
        self, session: Session, application_id: int, module_id: int, commit: bool = True
    ) -> None:
        module = self._get_external_module(session, application_id, module_id)
        session.delete(module)
        if commit:
            session.commit()
        else:
            session.flush()

    ######################################## --- CourseMapping + Feedback within Application --- ########################################

    def add_mapping_with_feedback(
        self, session: Session, application_id: int, external_module_id: int, tum_module_id: str, 
        feedback_payload: FeedbackCreate, commit: bool = True,
    ) -> CourseMapping:
        feedback_mapping = self._create_new_feedback_mapping(session, feedback_payload, commit=False)
        
        return self._add_mapping(
            session, application_id, external_module_id, tum_module_id, feedback_mapping.id, commit
        )

    def update_mapping(
        self, session: Session, application_id: int, mapping_id: int, payload: CourseMappingUpdate, commit: bool = True,
    ) -> CourseMapping:
        mapping = self._get_course_mapping(session, application_id, mapping_id)
        for key, value in payload.to_dict().items():
            setattr(mapping, key, value)
        return self._finalize(session, mapping, commit)

    def delete_mapping(
        self, session: Session, application_id: int, mapping_id: int, commit: bool = True
    ) -> None:
        mapping = self._get_course_mapping(session, application_id, mapping_id)
        external_module = mapping.external_module
        feedback = mapping.feedback

        # Ensure related feedback and external module are removed to avoid orphans.
        if feedback is not None:
            session.delete(feedback)
        if external_module is not None:
            session.delete(external_module)

        if commit:
            session.commit()
        else:
            session.flush()

    def update_feedback(
        self, session: Session, application_id: int, feedback_id: int, payload: FeedbackUpdate, commit: bool = True,
    ) -> FeedbackMapping:
        feedback = self._get_feedback(session, application_id, feedback_id)
        for key, value in payload.to_dict().items():
            setattr(feedback, key, value)
        return self._finalize(session, feedback, commit)
    
    def delete_feedback(
        self, session: Session, application_id: int, feedback_id: int, commit: bool = True
    ) -> None:
        feedback = self._get_feedback(session, application_id, feedback_id)
        session.delete(feedback)
        if commit:
            session.commit()
        else:
            session.flush()
