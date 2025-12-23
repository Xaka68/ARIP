from typing import Any
from dataclasses import asdict, dataclass
from decimal import Decimal



@dataclass
class TumModulePayload:
    """Data container for creating TumModule records; keep call sites tidy with many optional fields."""

    module_id: str
    title_en: str | None = None
    title_de: str | None = None
    credits: Decimal | None = None
    level: str | None = None
    total_hours: int | None = None
    module_area: str | None = None
    professor_name: str | None = None
    description_of_examination_method: str | None = None
    repeat_examination: str | None = None
    prerequisites: str | None = None
    content: str | None = None
    intended_learning_outcomes: str | None = None
    teaching_and_learning_methods: str | None = None
    media: str | None = None
    reading_list: str | None = None
    courses: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return {key: value for key, value in asdict(self).items() if value is not None}


@dataclass
class TumModuleUpdate:
    """Partial update payload; only non-None fields are applied."""

    title_en: str | None = None
    title_de: str | None = None
    credits: Decimal | None = None
    level: str | None = None
    total_hours: int | None = None
    module_area: str | None = None
    professor_name: str | None = None
    description_of_examination_method: str | None = None
    repeat_examination: str | None = None
    prerequisites: str | None = None
    content: str | None = None
    intended_learning_outcomes: str | None = None
    teaching_and_learning_methods: str | None = None
    media: str | None = None
    reading_list: str | None = None
    courses: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return {key: value for key, value in asdict(self).items() if value is not None}
