from fastapi import APIRouter

from app.api.routes.user_routes import users
from app.api.routes.user_routes import auth

router = APIRouter()

router.include_router(auth.router)
router.include_router(users.router)
