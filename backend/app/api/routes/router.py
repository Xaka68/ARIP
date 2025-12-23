from fastapi import APIRouter

from app.api.routes import modules, ai_compare, external_module_extraction
from app.api.routes.user_routes import auth, users

router = APIRouter()

router.include_router(modules.router)
router.include_router(ai_compare.router)
router.include_router(external_module_extraction.router)
