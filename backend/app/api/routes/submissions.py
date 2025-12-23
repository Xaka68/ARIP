from typing import List

from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps import get_submission_service
from app.db.models import Application, ExternalModule, RecognitionMapping
from app.schemas.submission_dto import (
    Analysis,
    Course,
    DocumentUpload,
    MessageEntry,
    PersonalInfo,
    ProfessorSubmission,
    RecognitionGroup,
    RecognitionUpdate,
    SubmissionCreate,
    SubmissionRead,
)
from app.services.application_submission_service import SubmissionService
from app.services.exceptions import RecognitionNotFoundError, SubmissionNotFoundError

router = APIRouter(prefix="/submissions", tags=["submissions"])


def _build_document_upload(payload: dict | None) -> DocumentUpload | None:
    if not payload:
        return None
    return DocumentUpload(**payload)


def _serialize_message(message) -> MessageEntry:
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


def _serialize_tum_course(mapping: RecognitionMapping) -> Course:
    module = mapping.tum_module
    title = ""
    credits = ""
    professor_name = None
    if module is not None:
        title = module.title_en or module.title_de or ""
        credits = str(module.credits) if module.credits is not None else ""
        professor_name = module.professor_name

    return Course(
        id=module.module_id if module is not None else "",
        moduleNo=module.module_id if module is not None else "",
        title=title,
        credits=credits,
        professorName=professor_name,
    )


def _serialize_recognition(mapping: RecognitionMapping) -> RecognitionGroup:
    analysis = None
    if mapping.ai_summary is not None or mapping.ai_similarity_score is not None:
        similarity = (
            int(mapping.ai_similarity_score)
            if mapping.ai_similarity_score is not None
            else 0
        )
        analysis = Analysis(
            analysis=mapping.ai_summary or "",
            similarityScore=similarity,
        )

    old_courses = [
        _serialize_external_module(course_mapping.external_module)
        for course_mapping in sorted(mapping.course_mappings, key=lambda item: item.id)
        if course_mapping.external_module is not None
    ]

    professor_submission = (
        ProfessorSubmission(**mapping.professor_submission)
        if mapping.professor_submission
        else None
    )

    return RecognitionGroup(
        id=str(mapping.id),
        oldCourses=old_courses,
        tumCourse=_serialize_tum_course(mapping),
        analysis=analysis,
        status=mapping.status,
        finalized=mapping.finalized,
        notes=mapping.notes,
        professorSubmission=professor_submission,
        messages=[_serialize_message(msg) for msg in mapping.messages],
    )


def _serialize_submission(submission: Application) -> SubmissionRead:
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


@router.get("", response_model=List[SubmissionRead])
def list_submissions(
    service: SubmissionService = Depends(get_submission_service),
) -> List[SubmissionRead]:
    return [_serialize_submission(sub) for sub in service.list_submissions()]


@router.post("", response_model=SubmissionRead, status_code=status.HTTP_201_CREATED)
def create_submission(
    payload: SubmissionCreate,
    service: SubmissionService = Depends(get_submission_service),
) -> SubmissionRead:
    record = service.create_submission(payload)
    return _serialize_submission(record)


@router.patch(
    "/{submission_id}/recognitions/{recognition_id}",
    response_model=SubmissionRead,
)
def update_recognition(
    submission_id: int,
    recognition_id: int,
    payload: RecognitionUpdate,
    service: SubmissionService = Depends(get_submission_service),
) -> SubmissionRead:
    try:
        record = service.update_recognition(submission_id, recognition_id, payload)
        return _serialize_submission(record)
    except SubmissionNotFoundError:
        raise HTTPException(status_code=404, detail="Submission not found.") from None
    except RecognitionNotFoundError:
        raise HTTPException(
            status_code=404, detail="Recognition entry not found."
        ) from None
