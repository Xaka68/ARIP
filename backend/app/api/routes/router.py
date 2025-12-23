from backend.app.api.routes import external_module_extraction
from fastapi import APIRouter

from app.api.routes import modules, ai_compare
from app.api.routes.user_routes import auth, users

router = APIRouter()

router.include_router(auth.router)
router.include_router(users.router)
router.include_router(modules.router)
router.include_router(ai_compare.router)
router.include_router(external_module_extraction.router)
