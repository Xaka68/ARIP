from __future__ import annotations

from app.api.schemas.submission_dto import (
    Analysis,
    Course,
    DocumentUpload,
    MessageEntry,
    PersonalInfo,
    ProfessorSubmission,
    RecognitionGroup,
    SubmissionRead,
)
from app.db.models import (
    Application,
    ExternalModule,
    RecognitionMapping,
    RecognitionMappingMessage,
    TumModule,
)


def _build_document_upload(payload: dict | None) -> DocumentUpload | None:
    if not payload:
        return None
    return DocumentUpload(**payload)


def _serialize_message(message: RecognitionMappingMessage) -> MessageEntry:
    attachments = (
        [DocumentUpload(**att) for att in (message.attachments or [])]
        if message.attachments
        else None
    )
    return MessageEntry(
        sender=message.sender,
        text=message.text,
        createdAt=message.created_at,
        attachments=attachments,
    )


def _serialize_external_module(module: ExternalModule) -> Course:
    return Course(
        id=str(module.id),
        moduleNo=module.module_code or "",
        title=module.module_name,
        credits=module.credits or "",
        originalGrade=module.grade,
        documentText=module.extracted_text,
        documentUpload=_build_document_upload(module.document_upload),
        studentNotes=module.student_notes,
    )


def _serialize_tum_course(module: TumModule | None) -> Course:
    title = ""
    credits = ""
    professor_name = None
    module_id = ""
    if module is not None:
        title = module.title_en or module.title_de or ""
        credits = str(module.credits) if module.credits is not None else ""
        professor_name = module.professor_name
        module_id = module.module_id

    return Course(
        id=module_id,
        moduleNo=module_id,
        title=title,
        credits=credits,
        professorName=professor_name,
    )


def _serialize_recognition(mapping: RecognitionMapping) -> RecognitionGroup:
    analysis = None
    if mapping.ai_summary is not None or mapping.ai_similarity_score is not None:
        similarity = int(mapping.ai_similarity_score or 0)
        analysis = Analysis(
            analysis=mapping.ai_summary or "",
            similarityScore=similarity,
        )

    professor_submission = (
        ProfessorSubmission(**mapping.professor_submission)
        if mapping.professor_submission
        else None
    )

    old_courses = [
        _serialize_external_module(course_mapping.external_module)
        for course_mapping in sorted(mapping.course_mappings, key=lambda item: item.id)
        if course_mapping.external_module is not None
    ]

    return RecognitionGroup(
        id=str(mapping.id),
        oldCourses=old_courses,
        tumCourse=_serialize_tum_course(mapping.tum_module),
        analysis=analysis,
        status=mapping.status,
        finalized=mapping.finalized,
        notes=mapping.notes,
        professorSubmission=professor_submission,
        messages=[_serialize_message(msg) for msg in mapping.messages],
    )


def serialize_submission(submission: Application) -> SubmissionRead:
    personal_info = PersonalInfo(**submission.personal_info)
    recognitions = [
        _serialize_recognition(mapping)
        for mapping in sorted(submission.recognition_mappings, key=lambda item: item.id)
    ]

    return SubmissionRead(
        id=str(submission.id),
        personalInfo=personal_info,
        recognitions=recognitions,
        gradeTranscript=_build_document_upload(submission.grade_transcript),
        gradingSystem=_build_document_upload(submission.grading_system),
        creditSystem=_build_document_upload(submission.credit_system),
        additionalNotes=submission.additional_notes,
        submittedAt=submission.created_at,
        updatedAt=submission.updated_at,
    )
