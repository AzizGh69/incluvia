import os
from pathlib import Path

from pydantic import Field, SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent

# Used only in local development, when no secret is set. It is public: never accept it elsewhere.
LOCAL_JWT_SECRET = "local-development-secret-not-for-real-use"

# ENV_FILE can name another settings file, for example the one of the main folder when working in a git worktree.
ENV_FILE = os.environ.get("ENV_FILE") or BACKEND_DIR / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=ENV_FILE, extra="ignore")

    database_url: str = "postgresql+psycopg://dauphine:dauphine@127.0.0.1:5434/dauphine_ey"
    # Comma-separated addresses of the interfaces allowed to call the API from a browser.
    cors_origins: str = "http://localhost:5173,http://localhost:5174,http://localhost:5175,http://localhost:5180"
    # Optional: everything except the AI routes works without a key.
    gemini_api_key: SecretStr | None = Field(default=None, validation_alias="GeminiApiKEy")
    groq_api_key: SecretStr | None = Field(default=None, validation_alias="Groq")
    # The order in which providers are asked, separated by commas (D-32). One without a key is skipped.
    ai_providers: str = "gemini,groq"
    # For all attempts at one provider. The longest wait for an answer is this, once per provider.
    ai_seconds_per_provider: float = Field(default=30, gt=0, le=120)
    # How long a provider is skipped after a quota error, when it does not say it itself.
    ai_quota_pause_seconds: float = Field(default=300, ge=0)
    # Proposed, the choice of model is open (Q-02).
    gemini_model: str = "gemini-3.8-flash"
    # For one attempt. A temporary failure or an invalid answer is tried again, up to gemini_attempts in total.
    gemini_timeout_seconds: float = Field(default=30, gt=0, le=120)
    gemini_attempts: int = Field(default=2, ge=1, le=5)
    groq_model: str = "openai/gpt-oss-120b"
    groq_timeout_seconds: float = Field(default=10, gt=0, le=120)
    groq_attempts: int = Field(default=2, ge=1, le=5)
    # "local" on a developer's computer. Any other value makes JWT_SECRET compulsory.
    environment: str = "local"
    # Signs the login tokens. Generate one with: python -c "import secrets; print(secrets.token_urlsafe(48))"
    jwt_secret: SecretStr | None = None
    access_token_minutes: int = Field(default=60, ge=1)

    @property
    def provider_order(self) -> list[str]:
        return list(dict.fromkeys(filter(None, (name.strip().lower() for name in self.ai_providers.split(",")))))

    @property
    def ai_configured(self) -> bool:
        keys = {"gemini": self.gemini_api_key, "groq": self.groq_api_key}
        return any(key and key.get_secret_value().strip() for name, key in keys.items() if name in self.provider_order)

    @property
    def signing_secret(self) -> str:
        secret = self.jwt_secret.get_secret_value() if self.jwt_secret else ""
        return secret or LOCAL_JWT_SECRET

    @model_validator(mode="after")
    def refuse_unknown_provider(self) -> "Settings":
        if not self.provider_order or set(self.provider_order) - {"gemini", "groq"}:
            raise ValueError("AI_PROVIDERS must list gemini, groq or both, separated by commas.")
        return self

    @model_validator(mode="after")
    def refuse_weak_secret_outside_local(self) -> "Settings":
        if self.environment.lower() != "local" and (
            self.signing_secret == LOCAL_JWT_SECRET or len(self.signing_secret) < 32
        ):
            raise ValueError("Set JWT_SECRET to a random value of at least 32 characters (ENVIRONMENT is not local).")
        return self


settings = Settings()
