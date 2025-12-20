from fastapi import APIRouter

from app.api.routes import modules
from app.api.routes.user_routes import auth, users

router = APIRouter()

router.include_router(auth.router)
router.include_router(users.router)
router.include_router(modules.router)
