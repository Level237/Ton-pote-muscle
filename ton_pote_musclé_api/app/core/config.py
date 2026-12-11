from pydantic import field_validator
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    PROJECT_NAME: str = "Ton Pote Musclé API"
    ENVIRONMENT: str = "development"
    DATABASE_URL: str = "postgresql+asyncpg://user:password@localhost:5432/fitness"
    SECRET_KEY: str = "changez_cette_valeur_en_production"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 11520
    CORS_ORIGINS: list[str] = ["*"]
    MEDIA_BASE_URL: str = "/static"

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def sanitize_database_url(cls, value: str) -> str:
        if not isinstance(value, str):
            return value
        cleaned = value.strip()
        if cleaned.startswith('f"') and cleaned.endswith('"'):
            cleaned = cleaned[2:-1]
        elif cleaned.startswith("f'") and cleaned.endswith("'"):
            cleaned = cleaned[2:-1]
        return cleaned.strip().strip('"').strip("'")

    model_config = {"env_file": ".env", "extra": "ignore"}


settings = Settings()
