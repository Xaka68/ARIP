from functools import lru_cache
from typing import List

from pydantic import AnyHttpUrl, Field
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application configuration loaded from environment variables."""

    app_name: str = "Course Recognition API"
    api_prefix: str = "/api"

    database_url: str = Field(
        default="postgresql+psycopg://postgres:postgres@localhost:5432/arip"
    )
    openai_api_key: str = Field(validation_alias="OPENAI_API_KEY")

    gemini_api_key: str = Field(validation_alias="GEMINI_API_KEY")
    gemini_model: str = Field(default="gemini-2.5-flash", validation_alias="GEMINI_MODEL")
    ai_provider: str = Field(default="gemini", validation_alias="AI_PROVIDER")
    max_llm_calls: int = Field(default=50, validation_alias="MAX_LLM_CALLS")
    debug_logging: bool = Field(default=False, validation_alias="DEBUG_LOGGING")

    jwt_secret: str = Field(validation_alias="JWT_SECRET")
    jwt_algorithm: str = Field(default="HS256", validation_alias="JWT_ALGORITHM")
    access_token_expire_minutes: int = Field(
        default=30, validation_alias="ACCESS_TOKEN_EXPIRE_MINUTES"
    )
    
    # Admin account credentials
    admin_username: str = Field(default="admin.tum", validation_alias="ADMIN_USERNAME")
    admin_first_name: str = Field(default="Admin", validation_alias="ADMIN_FIRST_NAME")
    admin_last_name: str = Field(default="TUM", validation_alias="ADMIN_LAST_NAME")
    admin_password: str = Field(default="Admin2024", validation_alias="ADMIN_PASSWORD")

    allowed_origins: List[AnyHttpUrl] = Field(
        default=[
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:4173",
            "http://localhost:3000",
            "http://127.0.0.1:3000",
        ],
        validation_alias="ALLOWED_ORIGINS",
    )

    class Config:
        env_file = ".env"
        case_sensitive = False


@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]
