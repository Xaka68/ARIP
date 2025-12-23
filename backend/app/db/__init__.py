from app.db.base import Base
from app.db.models import (
    Application,
    CourseMapping,
    ExternalModule,
    RecognitionMapping,
    RecognitionMappingMessage,
    Student,
    TumModule,
    User,
)

__all__ = [
    "Base",
    "Application",
    "CourseMapping",
    "ExternalModule",
    "RecognitionMapping",
    "RecognitionMappingMessage",
    "Student",
    "TumModule",
    "User",
]
