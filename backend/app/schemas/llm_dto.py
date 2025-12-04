from typing import List
from uuid import UUID

from pydantic import BaseModel, Field


class CompareRequest(BaseModel):
    target_module_id: UUID = Field(alias="targetModuleId")
    course_documents: List[str] = Field(alias="courseDocuments", min_length=1)


class CompareResponse(BaseModel):
    analysis: str
    similarityScore: int = Field(ge=0, le=100)


class ExtractRequest(BaseModel):
    file_base64: str = Field(alias="fileBase64")
    mime_type: str = Field(alias="mimeType")


class ExtractResponse(BaseModel):
    text: str

