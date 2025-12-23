from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field


class DocumentUpload(BaseModel):
    fileName: str
    fileBase64: str


class MessageEntry(BaseModel):
    sender: str
    text: str
    createdAt: datetime
    attachments: Optional[List[DocumentUpload]] = None


class Analysis(BaseModel):
    analysis: str
    similarityScore: int = Field(ge=0, le=100)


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
    analysis: Optional[Analysis] = None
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
    analysis: Optional[Analysis] = None
    professorSubmission: Optional[ProfessorSubmission] = None
    message: Optional[MessageEntry] = None
