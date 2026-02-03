from fastapi import APIRouter

from app.api.routes import (
    ai_compare,
    external_module_extraction,
    modules,
    submissions,
    system_translation,
)
from app.api.routes.user_routes import auth, users

router = APIRouter()

router.include_router(auth.router)
router.include_router(users.router)
router.include_router(modules.router)
router.include_router(ai_compare.router)
router.include_router(system_translation.router)
router.include_router(external_module_extraction.router)
router.include_router(submissions.router)
