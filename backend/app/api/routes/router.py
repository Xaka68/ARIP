from fastapi import APIRouter

from app.api.routes import (
    ai_compare,
    external_module_extraction,
    modules,
    submissions,
    system_translation,
)

router = APIRouter()

router.include_router(modules.router)
router.include_router(ai_compare.router)
router.include_router(system_translation.router)
router.include_router(external_module_extraction.router)
router.include_router(submissions.router)
