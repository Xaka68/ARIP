from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Any

from sqlalchemy.orm import Session

from app.db.models import TumModule

logger = logging.getLogger(__name__)


def _project_root() -> Path:
    return Path(__file__).resolve().parents[2]


def _load_json(path: Path) -> list[dict[str, Any]]:
    return json.loads(path.read_text(encoding="utf-8"))


def seed_tum_modules(session: Session) -> None:
    base_dir = _project_root()
    bsc_path = base_dir / "utils" / "modules_bsc.json"
    msc_path = base_dir / "utils" / "modules_msc.json"

    if not bsc_path.exists() or not msc_path.exists():
        logger.warning("Module JSON files not found. Skipping seed.")
        return

    records = _load_json(bsc_path) + _load_json(msc_path)
    if not records:
        logger.info("No module records found in JSON files.")
        return

    deduped: dict[str, dict[str, Any]] = {}
    for record in records:
        module_id = record.get("module_id")
        if not module_id:
            continue
        deduped[str(module_id)] = record

    for module_id, record in deduped.items():
        module = session.get(TumModule, module_id)
        if module is None:
            module = TumModule(module_id=module_id)
            session.add(module)

        module.title_en = record.get("title_en")
        module.title_de = record.get("title_de")
        module.credits = record.get("credits")
        module.level = record.get("level")
        module.total_hours = record.get("total_hours")
        module.module_area = record.get("module_area")
        module.professor_name = record.get("responsible_for_module")
        module.description_of_examination_method = record.get(
            "description_of_examination_method"
        )
        module.repeat_examination = record.get("repeat_examination")
        module.prerequisites = record.get("prerequisites")
        module.content = record.get("content")
        module.intended_learning_outcomes = record.get(
            "intended_learning_outcomes"
        )
        module.teaching_and_learning_methods = record.get(
            "teaching_and_learning_methods"
        )
        module.media = record.get("media")
        module.reading_list = record.get("reading_list")
        module.courses = record.get("courses")

    session.commit()
    logger.info("Seeded %s TUM modules.", len(deduped))
