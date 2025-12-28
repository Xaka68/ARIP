from __future__ import annotations

from datetime import datetime
from typing import List, Optional
from app.schemas.ai_dto import CreditSystemTranslation, Evaluation, GradingSystemTranslation

from pydantic import BaseModel, ConfigDict, Field


class DocumentUpload(BaseModel):
    fileName: str
    fileBase64: str
    mimeType: str = "application/pdf"


class MessageEntry(BaseModel):
    sender: str
    text: str
    createdAt: datetime
    attachments: Optional[List[DocumentUpload]] = None


class Course(BaseModel):
    id: str
    moduleNo: str
    title: str
    credits: str
    originalGrade: Optional[str] = None
    documentText: Optional[str] = None
    documentUpload: Optional[DocumentUpload] = None
    studentNotes: Optional[str] = Field(default=None, max_length=500)
    professorName: Optional[str] = None
    professorId: Optional[str] = None


class ProfessorSubmission(BaseModel):
    professorName: Optional[str] = None
    professorId: Optional[str] = None
    notes: Optional[str] = None
    submittedAt: Optional[datetime] = None


class RecognitionGroup(BaseModel):
    id: str
    oldCourses: List[Course]
    tumCourse: Course
    evaluation: Optional[Evaluation] = None
    status: str
    finalized: bool = False
    notes: Optional[str] = None
    professorSubmission: Optional[ProfessorSubmission] = None
    messages: List[MessageEntry] = Field(default_factory=list)


class PersonalInfo(BaseModel):
    firstNames: str
    lastNames: str
    matriculationNo: str
    email: str


class SubmissionBase(BaseModel):
    personalInfo: PersonalInfo
    recognitions: List[RecognitionGroup]
    gradeTranscript: Optional[DocumentUpload] = None
    gradingSystem: Optional[DocumentUpload] = None
    creditSystem: Optional[DocumentUpload] = None
    gradingSystemTranslation: GradingSystemTranslation
    creditSystemTranslation: CreditSystemTranslation
    additionalNotes: Optional[str] = None


class SubmissionCreate(SubmissionBase):
    pass


class SubmissionRead(SubmissionBase):
    id: str
    submittedAt: datetime
    updatedAt: datetime

    model_config = ConfigDict(from_attributes=True)


class RecognitionUpdate(BaseModel):
    status: Optional[str] = None
    finalized: Optional[bool] = None
    notes: Optional[str] = None
    evaluation: Optional[Evaluation] = None
    professorSubmission: Optional[ProfessorSubmission] = None
    message: Optional[MessageEntry] = None
