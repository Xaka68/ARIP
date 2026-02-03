import logging
from contextlib import asynccontextmanager
from typing import Optional

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes.router import router
from app.core.config import Settings, get_settings
from app.db.init_db import init_db
from app.db.session import get_session_factory
from app.services.semantic_search_service import SemanticSearchService

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("app.main")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize database and seed TUM modules
    init_db()
    
    # Initialize SemanticSearchService AFTER TUM modules are loaded
    logger.info("Initializing SemanticSearchService with TUM module embeddings...")
    session = get_session_factory()()
    try:
        app.state.semantic_search_service = SemanticSearchService(session)
        logger.info("SemanticSearchService initialized successfully")
    finally:
        session.close()
    
    yield


def create_app(settings: Optional[Settings] = None) -> FastAPI:
    settings = settings or get_settings()
    allowed_origins = [str(o).rstrip("/") for o in settings.allowed_origins]

    app = FastAPI(title=settings.app_name, lifespan=lifespan)

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(
        request: Request, exc: RequestValidationError
    ):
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

    app.include_router(router, prefix=settings.api_prefix)

    return app

app = create_app()
