import logging

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import llm, modules, submissions
from app.core.config import get_settings
from app.db.init_db import init_db

settings = get_settings()
allowed_origins = [str(o).rstrip("/") for o in settings.allowed_origins]

app = FastAPI(title=settings.app_name)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("app.main")
logger.info("Allowed origins: %s", settings.allowed_origins)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    logger.error("Validation error: %s", exc.errors())
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={"detail": exc.errors(), "body": exc.body},
    )

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(modules.router, prefix=settings.api_prefix)
app.include_router(submissions.router, prefix=settings.api_prefix)
app.include_router(llm.router, prefix=settings.api_prefix)


@app.on_event("startup")
def _startup() -> None:
    init_db()

