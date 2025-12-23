from typing import List

from pydantic import BaseModel, Field


class CompareRequest(BaseModel):
    targetModuleId: str = Field(alias="targetModuleId")
    courseDocuments: List[str] = Field(alias="courseDocuments", min_length=1)


class CompareResponse(BaseModel):
    analysis: str
    similarityScore: int = Field(ge=0, le=100)


class ExtractRequest(BaseModel):
    fileBase64: str = Field(alias="fileBase64")
    mimeType: str = Field(alias="mimeType")


class ExtractResponse(BaseModel):
    text: str
