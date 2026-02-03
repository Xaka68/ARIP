from __future__ import annotations

from app.api.schemas.submission_dto import (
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
from app.schemas.ai_dto import CreditSystemTranslation, Evaluation, GradingSystemTranslation

def _build_document_upload(payload: dict | None) -> DocumentUpload | None:
    if not payload:
        return None
    safe_payload = {
        key: payload.get(key)
        for key in ("fileName", "fileBase64", "mimeType")
        if key in payload
    }
    if "mimeType" not in safe_payload:
        safe_payload["mimeType"] = "application/pdf"
    return DocumentUpload(**safe_payload)


def _empty_translation(model: type) -> CreditSystemTranslation | GradingSystemTranslation:
    if model is CreditSystemTranslation:
        return CreditSystemTranslation(
            summary="No credit system translation extracted.",
            ects_formula="Not available.",
            calculation_steps=[],
        )
    return GradingSystemTranslation(
        summary="No grading system translation extracted.",
        tum_formula="Not available.",
        calculation_steps=[],
    )


def _extract_translation(
    payload: dict | None, model: type
) -> CreditSystemTranslation | GradingSystemTranslation:
    translation_payload = payload.get("translation") if payload else None
    if isinstance(translation_payload, dict):
        try:
            return model(**translation_payload)
        except Exception:
            return _empty_translation(model)
    return _empty_translation(model)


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


def _serialize_tum_course(module: TumModule | None, professor_id: str | None = None) -> Course:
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
        professorId=professor_id,
    )


def _serialize_recognition(mapping: RecognitionMapping, professor_id_map: dict[str, str] | None = None) -> RecognitionGroup:
    evaluation = None
    if mapping.evaluation:
        evaluation = (
            Evaluation(**mapping.evaluation)
            if mapping.evaluation
            else None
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

    # Get professor ID from mapping if available
    prof_id = None
    if professor_id_map and mapping.tum_module_id:
        prof_id = professor_id_map.get(mapping.tum_module_id)

    return RecognitionGroup(
        id=str(mapping.id),
        oldCourses=old_courses,
        tumCourse=_serialize_tum_course(mapping.tum_module, professor_id=prof_id),
        evaluation=evaluation,
        status=mapping.status,
        finalized=mapping.finalized,
        notes=mapping.notes,
        professorSubmission=professor_submission,
        messages=[_serialize_message(msg) for msg in mapping.messages],
    )


def serialize_submission(submission: Application, professor_id_map: dict[str, str] | None = None) -> SubmissionRead:
    personal_info = PersonalInfo(**submission.personal_info)
    recognitions = [
        _serialize_recognition(mapping, professor_id_map)
        for mapping in sorted(submission.recognition_mappings, key=lambda item: item.id)
    ]

    return SubmissionRead(
        id=str(submission.id),
        personalInfo=personal_info,
        recognitions=recognitions,
        gradeTranscript=_build_document_upload(submission.grade_transcript),
        gradingSystem=_build_document_upload(submission.grading_system),
        creditSystem=_build_document_upload(submission.credit_system),
        gradingSystemTranslation=_extract_translation(submission.grading_system, GradingSystemTranslation),
        creditSystemTranslation=_extract_translation(submission.credit_system, CreditSystemTranslation),
        additionalNotes=submission.additional_notes,
        submittedAt=submission.created_at,
        updatedAt=submission.updated_at,
    )
