from app.db.base import Base
from app.db.models import (
    Application,
    ApplicationDocument,
    CourseMapping,
    ExternalModule,
    RecognitionMapping,
    TumModule,
    User,
)

__all__ = [
    "Base",
    "Application",
    "ApplicationDocument",
    "CourseMapping",
    "ExternalModule",
    "RecognitionMapping",
    "TumModule",
    "User",
]
