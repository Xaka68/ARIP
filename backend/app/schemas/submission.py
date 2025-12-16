from datetime import datetime
from typing import List, Optional
from uuid import UUID

from pydantic import BaseModel, Field

class DocumentUpload(BaseModel):
    fileName: str
    fileBase64: str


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