from __future__ import annotations

from app.db.models import TumModule


def build_reference_data(module: TumModule) -> dict:
    return {
        "module_id": module.module_id,
        "title_en": module.title_en,
        "title_de": module.title_de,
        "credits": float(module.credits) if module.credits is not None else None,
        "total_hours": module.total_hours,
        "level": module.level,
        "module_area": module.module_area,
        "description_of_examination_method": module.description_of_examination_method,
        "prerequisites": module.prerequisites,
        "content": module.content,
        "intended_learning_outcomes": module.intended_learning_outcomes,
        "teaching_and_learning_methods": module.teaching_and_learning_methods,
        "media": module.media,
        "reading_list": module.reading_list,
        "courses": module.courses,
        "professor_name": module.professor_name,
    }
