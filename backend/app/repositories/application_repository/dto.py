from __future__ import annotations

from typing import Any
from dataclasses import asdict, dataclass
from decimal import Decimal
from datetime import datetime

JSONDict = dict[str, Any]
JSONList = list[JSONDict]



def _non_null_dict(payload: Any) -> dict[str, Any]:
    """Convert a dataclass to a dict, dropping None values."""

    return {key: value for key, value in asdict(payload).items() if value is not None}


@dataclass
class ApplicationCreate:
    personal_info: JSONDict
    grade_transcript: JSONDict | None = None
    grading_system: JSONDict | None = None
    credit_system: JSONDict | None = None
    additional_notes: str | None = None
    student_id: str | None = None  # FK to users table (only for logged-in students)
    matriculation_number: str | None = None  # Always extracted from personalInfo

    def to_dict(self) -> dict[str, Any]:
        return _non_null_dict(self)


@dataclass
class ApplicationUpdate:
    personal_info: JSONDict | None = None
    grade_transcript: JSONDict | None = None
    grading_system: JSONDict | None = None
    credit_system: JSONDict | None = None
    additional_notes: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return _non_null_dict(self)


# External module payloads
@dataclass
class ExternalModuleCreate:
    module_name: str
    module_code: str | None = None
    credits: str | None = None
    grade: str | None = None
    extracted_text: str | None = None
    student_notes: str | None = None
    document_upload: JSONDict | None = None

    def to_dict(self) -> dict[str, Any]:
        return _non_null_dict(self)


@dataclass
class ExternalModuleUpdate:
    module_name: str | None = None
    module_code: str | None = None
    credits: str | None = None
    grade: str | None = None
    extracted_text: str | None = None
    student_notes: str | None = None
    document_upload: JSONDict | None = None

    def to_dict(self) -> dict[str, Any]:
        return _non_null_dict(self)


# Recognition mapping payloads
@dataclass
class RecognitionMappingCreate:
    tum_module_id: str
    status: str | None = None
    finalized: bool | None = None
    notes: str | None = None
    professor_submission: JSONDict | None = None
    evaluation: JSONDict | None = None

    def to_dict(self) -> dict[str, Any]:
        return _non_null_dict(self)


@dataclass
class RecognitionMappingUpdate:
    status: str | None = None
    finalized: bool | None = None
    notes: str | None = None
    professor_submission: JSONDict | None = None
    evaluation: JSONDict | None = None

    def to_dict(self) -> dict[str, Any]:
        return _non_null_dict(self)


# Course mapping payloads
@dataclass
class CourseMappingCreate:
    recognition_mapping_id: int
    external_module_id: int

    def to_dict(self) -> dict[str, Any]:
        return _non_null_dict(self)


@dataclass
class RecognitionMappingMessageCreate:
    sender: str
    text: str
    created_at: datetime | None = None
    attachments: JSONList | None = None

    def to_dict(self) -> dict[str, Any]:
        return _non_null_dict(self)
