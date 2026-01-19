from __future__ import annotations

from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.db.models import (
    Application,
    CourseMapping,
    ExternalModule,
    RecognitionMapping,
    RecognitionMappingMessage,
)
from app.repositories.application_repository.dto import (
    ApplicationCreate,
    ApplicationUpdate,
    CourseMappingCreate,
    ExternalModuleCreate,
    ExternalModuleUpdate,
    RecognitionMappingCreate,
    RecognitionMappingMessageCreate,
    RecognitionMappingUpdate,
)


class ApplicationAggregateRepository:
    """Aggregate-root repository managing applications and their child entities."""

    ############################################  --- Helpers --- ##################################################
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
        stmt = select(ExternalModule).where(
            ExternalModule.id == module_id,
            ExternalModule.application_id == application_id,
        )
        module = session.execute(stmt).scalar_one_or_none()
        if module is None:
            raise ValueError(
                f"ExternalModule {module_id} not found for Application {application_id}"
            )
        return module

    def _get_recognition_mapping(
        self, session: Session, application_id: int, recognition_mapping_id: int
    ) -> RecognitionMapping:
        stmt = select(RecognitionMapping).where(
            RecognitionMapping.id == recognition_mapping_id,
            RecognitionMapping.application_id == application_id,
        )
        recognition_mapping = session.execute(stmt).scalar_one_or_none()
        if recognition_mapping is None:
            raise ValueError(
                f"RecognitionMapping {recognition_mapping_id} not found for Application {application_id}"
            )
        return recognition_mapping

    ############################################################# --- Application CRUD --- ##################################################################
    def get(self, session: Session, application_id: int, with_children: bool = False
            ) -> Application | None:
        stmt = select(Application).where(Application.id == application_id)
        if with_children:
            stmt = stmt.options(
                selectinload(Application.recognition_mappings)
                .selectinload(RecognitionMapping.course_mappings)
                .selectinload(CourseMapping.external_module),
                selectinload(Application.recognition_mappings).selectinload(
                    RecognitionMapping.messages
                ),
                selectinload(Application.recognition_mappings).selectinload(
                    RecognitionMapping.tum_module
                ),
                selectinload(Application.external_modules),
            )
        return session.execute(stmt).scalar_one_or_none()

    def list(
        self,
        session: Session,
        offset: int = 0,
        limit: int = 100,
        with_children: bool = False,
    ) -> list[Application]:
        """
        Retrieve a paginated list of applications, optionally with all child relationships.
        
        Args:
            session: SQLAlchemy database session
            offset: Number of records to skip (for pagination)
            limit: Maximum number of records to return (default 100)
            with_children: If True, eagerly loads all child relationships to avoid N+1 queries:
                - recognition_mappings → course_mappings → external_module
                - recognition_mappings → messages
                - recognition_mappings → tum_module
                - external_modules
                
        Returns:
            List of Application objects ordered by created_at (newest first)
            
        Note:
            When with_children=True, uses SQLAlchemy's selectinload to efficiently
            fetch all nested relationships in a minimal number of queries.
        """
        stmt = (
            select(Application)
            .order_by(Application.created_at.desc())
            .offset(offset)
            .limit(limit)
        )
        if with_children:
            stmt = stmt.options(
                selectinload(Application.recognition_mappings)
                .selectinload(RecognitionMapping.course_mappings)
                .selectinload(CourseMapping.external_module),
                selectinload(Application.recognition_mappings).selectinload(
                    RecognitionMapping.messages
                ),
                selectinload(Application.recognition_mappings).selectinload(
                    RecognitionMapping.tum_module
                ),
                selectinload(Application.external_modules),
            )
        result = session.execute(stmt)
        return list(result.scalars())
    
    def get_by_student_id(
        self,
        session: Session,
        student_id: str,
        with_children: bool = False,
    ) -> list[Application]:
        """Get all applications for a specific student."""
        stmt = (
            select(Application)
            .where(Application.student_id == student_id)
            .order_by(Application.created_at.desc())
        )
        if with_children:
            stmt = stmt.options(
                selectinload(Application.recognition_mappings)
                .selectinload(RecognitionMapping.course_mappings)
                .selectinload(CourseMapping.external_module),
                selectinload(Application.recognition_mappings).selectinload(
                    RecognitionMapping.messages
                ),
                selectinload(Application.recognition_mappings).selectinload(
                    RecognitionMapping.tum_module
                ),
                selectinload(Application.external_modules),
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
        self,
        session: Session,
        application_id: int,
        payload: ExternalModuleCreate,
        commit: bool = True,
    ) -> ExternalModule:
        self._get_application(session, application_id)
        module = ExternalModule(application_id=application_id, **payload.to_dict())
        session.add(module)
        return self._finalize(session, module, commit)

    def get_external_module(self, session: Session, application_id: int, module_id: int):
        return self._get_external_module(session, application_id, module_id)

    def update_external_module(
        self,
        session: Session,
        application_id: int,
        module_id: int,
        payload: ExternalModuleUpdate,
        commit: bool = True,
    ) -> ExternalModule:
        module = self._get_external_module(session, application_id, module_id)
        for key, value in payload.to_dict().items():
            setattr(module, key, value)
        return self._finalize(session, module, commit)

    ######################################## --- RecognitionMappings + CourseMappings --- ########################################
    def create_recognition_mapping(
        self,
        session: Session,
        application_id: int,
        payload: RecognitionMappingCreate,
        commit: bool = True,
    ) -> RecognitionMapping:
        self._get_application(session, application_id)
        recognition_mapping = RecognitionMapping(
            application_id=application_id, **payload.to_dict()
        )
        session.add(recognition_mapping)
        return self._finalize(session, recognition_mapping, commit)

    def update_recognition_mapping(
        self,
        session: Session,
        application_id: int,
        recognition_mapping_id: int,
        payload: RecognitionMappingUpdate,
        commit: bool = True,
    ) -> RecognitionMapping:
        recognition_mapping = self._get_recognition_mapping(
            session, application_id, recognition_mapping_id
        )
        for key, value in payload.to_dict().items():
            setattr(recognition_mapping, key, value)
        return self._finalize(session, recognition_mapping, commit)

    def add_course_mapping(
        self, session: Session, payload: CourseMappingCreate, commit: bool = True
    ) -> CourseMapping:
        mapping = CourseMapping(**payload.to_dict())
        session.add(mapping)
        return self._finalize(session, mapping, commit)

    def add_message(
        self,
        session: Session,
        recognition_mapping_id: int,
        payload: RecognitionMappingMessageCreate,
        commit: bool = True,
    ) -> RecognitionMappingMessage:
        message = RecognitionMappingMessage(
            recognition_mapping_id=recognition_mapping_id, **payload.to_dict()
        )
        session.add(message)
        return self._finalize(session, message, commit)
