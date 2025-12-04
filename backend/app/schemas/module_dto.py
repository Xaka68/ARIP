from uuid import UUID

from pydantic import BaseModel, Field, model_serializer


class ModuleBase(BaseModel):
    module_no: str = Field(examples=["IN0001"])
    title: str
    credits: int = Field(ge=0, le=30)
    description: str
    professor_name: str | None = None
    professor_id: str | None = None


class ModuleCreate(ModuleBase):
    pass


class ModuleRead(ModuleBase):
    id: UUID

    @model_serializer
    def serialize_model(self):
        return {
            "id": str(self.id),
            "moduleNo": self.module_no,
            "title": self.title,
            "credits": self.credits,
            "description": self.description,
            "professorName": self.professor_name,
            "professorId": self.professor_id,
        }

    class Config:
        from_attributes = True

