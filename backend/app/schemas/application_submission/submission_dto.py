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
    title: str
    credits: str
    professorName: Optional[str] = None
    professorId: Optional[str] = None


class DocumentUpload(BaseModel):
    fileName: str
    fileBase64: str



