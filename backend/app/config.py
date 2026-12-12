from pathlib import Path

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BACKEND_DIR / ".env", extra="ignore")

    database_url: str = "postgresql+psycopg://dauphine:dauphine@127.0.0.1:5434/dauphine_ey"
    # Comma-separated addresses of the interfaces allowed to call the API from a browser.
    cors_origins: str = "http://localhost:5173,http://localhost:5174,http://localhost:5175,http://localhost:5180"
    # Optional: everything except the AI routes works without it.
    gemini_api_key: SecretStr | None = Field(default=None, validation_alias="GeminiApiKEy")

    @property
    def ai_configured(self) -> bool:
        return bool(self.gemini_api_key and self.gemini_api_key.get_secret_value())


settings = Settings()
