from app.db.base import Base
from app.db.models import (
    Application,
    CourseMapping,
    ExternalModule,
    FeedbackMapping,
    Student,
    TumModule,
    User,
)

__all__ = [
    "Base",
    "Application",
    "CourseMapping",
    "ExternalModule",
    "FeedbackMapping",
    "Student",
    "TumModule",
    "User",
]
