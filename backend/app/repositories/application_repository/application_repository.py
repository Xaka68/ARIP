from __future__ import annotations
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.db.models import (
    Application,
    ApplicationDocument,
    CourseMapping,
    ExternalModule,
    RecognitionMapping,
)
from app.repositories.application_repository.dto import (
    ApplicationCreate,
    ApplicationDocumentCreate,
    ApplicationUpdate,
    ExternalModuleCreate,
    ExternalModuleUpdate,
    RecognitionMappingCreate,
    RecognitionMappingUpdate,
    CourseMappingUpdate,
)

class ApplicationAggregateRepository:
    """
    Aggregate-root repository managing Applications and their children:
    ExternalModule, CourseMapping, and FeedbackMapping.
    """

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
            .join(RecognitionMapping)
            .where(
                CourseMapping.mapping_id == mapping_id,
                RecognitionMapping.application_id == application_id,
            )
        )
        mapping = session.execute(stmt).scalar_one_or_none()
        if mapping is None:
            raise ValueError(
                f"CourseMapping {mapping_id} not found for Application {application_id}"
            )
        return mapping

    def _get_recognition_mapping(
        self, session: Session, application_id: int, recognition_mapping_id: int
    ) -> RecognitionMapping:
        stmt = (
            select(RecognitionMapping)
            .join(CourseMapping, RecognitionMapping.id == CourseMapping.mapping_id)
            .join(ExternalModule)
            .where(
                RecognitionMapping.id == recognition_mapping_id,
                ExternalModule.application_id == application_id,
            )
        )
        recognition_mapping = session.execute(stmt).scalar_one_or_none()
        if recognition_mapping is None:
            raise ValueError(
                f"RecognitionMapping {recognition_mapping_id} not found for Application {application_id}"
            )
        return recognition_mapping
    
    def _add_course_mapping(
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
    
    def _create_new_recognition_mapping(
        self, session: Session, recognition_mapping_payload: RecognitionMappingCreate, commit: bool = True,
    ) -> RecognitionMapping:
        recognition_mapping = RecognitionMapping(**recognition_mapping_payload.to_dict())
        session.add(recognition_mapping)
        return self._finalize(session, recognition_mapping, commit)
    


    ############################################################# --- Application CRUD --- ##################################################################
    def get(self, session: Session, application_id: int, with_children: bool = False
            ) -> Application | None:
        stmt = select(Application).where(Application.id == application_id)
        if with_children:
            stmt = stmt.options(
                    selectinload(Application.external_modules).selectinload(ExternalModule.course_mappings),
                    selectinload(Application.recognition_mappings),
                    joinedload(Application.student),
            )
        return session.execute(stmt).scalar_one_or_none()

    def list( self, session: Session, offset: int = 0, limit: int = 100, with_children: bool = False
             ) -> list[Application]:
        stmt = select(Application).offset(offset).limit(limit)
        if with_children:
            stmt = stmt.options(
                    selectinload(Application.external_modules).selectinload(ExternalModule.course_mappings),
                    selectinload(Application.recognition_mappings),
                    joinedload(Application.student),
            )
        result = session.execute(stmt)
        return list(result.scalars())

    def create(
        self,
        session: Session,
        payload: ApplicationCreate,
        document_payload: ApplicationDocumentCreate | None = None,
        commit: bool = True,
    ) -> Application:
        """Create an application, optionally with document content."""

        application = Application(**payload.to_dict())
        session.add(application)
        session.flush()

        if document_payload is not None:
            documents = ApplicationDocument(
                application_id=application.id, **document_payload.to_dict()
            )
            session.add(documents)

        return self._finalize(session, application, commit)

    def create_with_documents(
        self,
        session: Session,
        application_payload: ApplicationCreate,
        document_payload: ApplicationDocumentCreate,
        commit: bool = True,
    ) -> Application:
        """Create an application and its associated document content."""

        application = Application(**application_payload.to_dict())
        session.add(application)
        session.flush()

        documents = ApplicationDocument(
            application_id=application.id, **document_payload.to_dict()
        )
        session.add(documents)
        return self._finalize(session, application, commit)

    def update(self, session: Session, application_id: int, payload: ApplicationUpdate, commit: bool = True
               )-> Application:
        application = self._get_application(session, application_id)
        for key, value in payload.to_dict().items():
            setattr(application, key, value)
        return self._finalize(session, application, commit)

    def set_application_documents(
        self,
        session: Session,
        application_id: int,
        document_payload: ApplicationDocumentCreate,
        commit: bool = True,
    ) -> ApplicationDocument:
        """Create or replace the document content for an application."""

        application = self._get_application(session, application_id)
        doc = session.get(ApplicationDocument, application.id)
        if doc is None:
            doc = ApplicationDocument(
                application_id=application.id, **document_payload.to_dict()
            )
            session.add(doc)
        else:
            for key, value in document_payload.to_dict().items():
                setattr(doc, key, value)
        return self._finalize(session, doc, commit)

    def delete(self, session: Session, application_id: int, commit: bool = True) -> None:
        application = self._get_application(session, application_id)
        session.delete(application)
        if commit:
            session.commit()
        else:
            session.flush()


    ##################################### --- ExternalModule CRUD within Application --- #####################################
    def add_external_module( self, session: Session, application_id: int, payload: ExternalModuleCreate, commit: bool = True
                            ) -> ExternalModule:
        self._get_application(session, application_id)
        module = ExternalModule(application_id=application_id, **payload.to_dict())
        session.add(module)
        return self._finalize(session, module, commit)

    def get_external_module(self, session: Session, application_id: int, module_id: int):
        return self._get_external_module(session, application_id, module_id)

    def update_external_module(self, session: Session, application_id: int, module_id: int, payload: ExternalModuleUpdate, commit: bool = True
                               ) -> ExternalModule:
        module = self._get_external_module(session, application_id, module_id)
        for key, value in payload.to_dict().items():
            setattr(module, key, value)
        return self._finalize(session, module, commit)

    def delete_external_module(self, session: Session, application_id: int, module_id: int, commit: bool = True
                               ) -> None:
        module = self._get_external_module(session, application_id, module_id)
        session.delete(module)
        if commit:
            session.commit()
        else:
            session.flush()

    ######################################## --- CourseMapping + Feedback within Application --- ########################################

    def add_course_mapping( self, session: Session, application_id: int, external_module_id: int, tum_module_id: str, 
        recognition_mapping_id, commit: bool = True
        ) -> CourseMapping:
        return self._add_course_mapping(
            session, application_id, external_module_id, tum_module_id, recognition_mapping_id, commit
        )
    
    def create_recognition_mapping(self, session: Session, recognition_module_payload: RecognitionMappingCreate,commit: bool = True) -> RecognitionMapping:
        recognition_mapping = self._create_new_recognition_mapping(session, recognition_module_payload, commit)
        return recognition_mapping

    def update_course_mapping(self, session: Session, application_id: int, mapping_id: int, payload: CourseMappingUpdate, commit: bool = True
                              ) -> CourseMapping:
        mapping = self._get_course_mapping(session, application_id, mapping_id)
        for key, value in payload.to_dict().items():
            setattr(mapping, key, value)
        return self._finalize(session, mapping, commit)

    def delete_mapping(self, session: Session, application_id: int, mapping_id: int, commit: bool = True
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

    def update_recognition_mapping(self, session: Session, application_id: int, recognition_mapping_id: int, 
                                   payload: RecognitionMappingUpdate, commit: bool = True
                                   ) -> RecognitionMapping:
        recognition_mapping = self._get_recognition_mapping(session, application_id, recognition_mapping_id)
        for key, value in payload.to_dict().items():
            setattr(recognition_mapping, key, value)
        return self._finalize(session, recognition_mapping, commit)
    
    def delete_recognition_mapping(self, session: Session, application_id: int, recognition_mapping_id: int, commit: bool = True
                                   ) -> None:
        recognition_mapping = self._get_recognition_mapping(session, application_id, recognition_mapping_id)
        session.delete(recognition_mapping)
        if commit:
            session.commit()
        else:
            session.flush()
