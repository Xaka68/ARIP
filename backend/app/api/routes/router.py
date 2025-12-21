from fastapi import APIRouter

from app.api.routes import modules, module_extraction, ai_compare
from app.api.routes.user_routes import auth, users

router = APIRouter()

router.include_router(auth.router)
router.include_router(users.router)
router.include_router(modules.router)
router.include_router(ai_compare.router)
router.include_router(module_extraction.router)
