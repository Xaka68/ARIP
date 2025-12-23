from fastapi import APIRouter

from app.api.routes import llm, modules, submissions

router = APIRouter()

router.include_router(modules.router)
router.include_router(submissions.router)
router.include_router(llm.router)
