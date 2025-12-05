from datetime import datetime
from typing import List, Optional
from uuid import UUID

from pydantic import BaseModel, Field


class Course(BaseModel):
    id: str
    moduleNo: str
    title: str
    credits: str
    originalGrade: Optional[str] = None
    documentText: Optional[str] = None
    studentNotes: Optional[str] = Field(default=None, max_length=500)
    professorName: Optional[str] = None
    professorId: Optional[str] = None


class TumCourse(BaseModel):
    id: str
    moduleNo: str
    title: str
    credits: str
    professorName: Optional[str] = None
    professorId: Optional[str] = None


class Analysis(BaseModel):
    analysis: str
    similarityScore: int = Field(ge=0, le=100)
    studentMessage: Optional[str] = None
    professorRequestMessage: Optional[str] = None
    professorSubmission: Optional["ProfessorSubmission"] = None
    additionalDocuments: List["DocumentUpload"] = []
    studentResponses: List[str] = []


class RecognitionGroup(BaseModel):
    id: str
    oldCourses: List[Course]
    tumCourse: TumCourse
    analysis: Optional[Analysis] = None
    status: str
    notes: Optional[str] = None
    studentMessage: Optional[str] = None
    professorRequestMessage: Optional[str] = None
    professorSubmission: Optional["ProfessorSubmission"] = None
    additionalDocuments: List["DocumentUpload"] = []
    studentResponses: List[str] = []


class ProfessorSubmission(BaseModel):
    professorName: Optional[str] = None
    professorId: Optional[str] = None
    notes: Optional[str] = None
    submittedAt: Optional[datetime] = None


class DocumentUpload(BaseModel):
    fileName: str
    fileBase64: str


class ProfessorSubmission(BaseModel):
    professorName: Optional[str] = None
    professorId: Optional[str] = None
    notes: Optional[str] = None
    submittedAt: Optional[datetime] = None


class DocumentUpload(BaseModel):
    fileName: str
    fileBase64: str

class PersonalInfo(BaseModel):
    firstNames: str
    lastNames: str
    matriculationNo: str
    email: str


class SubmissionBase(BaseModel):
    personalInfo: PersonalInfo
    recognitions: List[RecognitionGroup]
    gradeTranscript: DocumentUpload
    gradingSystem: DocumentUpload
    creditSystem: DocumentUpload
    additionalNotes: Optional[str] = None


class SubmissionCreate(SubmissionBase):
    studentMessage: Optional[str] = None
    professorRequestMessage: Optional[str] = None
    professorSubmission: Optional[ProfessorSubmission] = None
    additionalDocuments: Optional[List[DocumentUpload]] = None
    studentResponse: Optional[str] = None
    


class SubmissionRead(SubmissionBase):
    id: UUID
    submittedAt: datetime
    updatedAt: datetime

    class Config:
        from_attributes = True


class RecognitionUpdate(BaseModel):
    status: Optional[str] = None
    notes: Optional[str] = None
    analysis: Optional[Analysis] = None
    studentMessage: Optional[str] = None
    professorRequestMessage: Optional[str] = None
    professorSubmission: Optional[ProfessorSubmission] = None
    additionalDocuments: Optional[List[DocumentUpload]] = None
    studentResponse: Optional[str] = None
