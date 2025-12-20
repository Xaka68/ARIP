from typing import Any
from dataclasses import asdict, dataclass
from decimal import Decimal

JSONDict = dict[str, Any]



def _non_null_dict(payload: Any) -> dict[str, Any]:
    """Convert a dataclass to a dict, dropping None values."""

    return {key: value for key, value in asdict(payload).items() if value is not None}


@dataclass
class ApplicationCreate:
    student_id: int
    grade_transcript: str
    grading_system: str
    credit_system: str
    status: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return _non_null_dict(self)


@dataclass
class ApplicationUpdate:
    status: str | None = None
    grade_transcript: str | None = None
    grading_system: str | None = None
    credit_system: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return _non_null_dict(self)


@dataclass
class ApplicationDocumentCreate:
    grade_transcript_data: str
    grading_system_data: str
    credit_system_data: str

    def to_dict(self) -> dict[str, Any]:
        return _non_null_dict(self)


# External module payloads
@dataclass
class ExternalModuleCreate:
    title: str
    file_name: str
    file_data: str
    moduleNo: str | None = None
    grade: str | None = None
    extracted_description: str | None = None
    student_notes: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return _non_null_dict(self)


@dataclass
class ExternalModuleUpdate:
    title: str | None = None
    moduleNo: str | None = None
    grade: str | None = None
    extracted_description: str | None = None
    student_notes: str | None = None
    file_name: str | None = None
    file_data: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return _non_null_dict(self)


# Feedback payloads
@dataclass
class RecognitionMappingCreate:
    ai_similarity_score: Decimal | None = None
    ai_summary: str | None = None
    reviewer_comment: str | None = None
    decision: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return _non_null_dict(self)


@dataclass
class RecognitionMappingUpdate:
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
