import os
from pathlib import Path

from pydantic import Field, SecretStr, field_validator, model_validator
from sqlalchemy.engine import make_url
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent

# Used only in local development, when no secret is set. It is public: never accept it elsewhere.
LOCAL_JWT_SECRET = "local-development-secret-not-for-real-use"

# The password of the local database in docker-compose.yml. It is public: never accept it elsewhere.
LOCAL_DATABASE_PASSWORD = "dauphine"

# ENV_FILE can name another settings file, for example the one of the main folder when working in a git worktree.
ENV_FILE = os.environ.get("ENV_FILE") or BACKEND_DIR / ".env"


class Settings(BaseSettings):
    # A startup error must not print the values: they include the database password and the secrets.
    model_config = SettingsConfigDict(env_file=ENV_FILE, extra="ignore", hide_input_in_errors=True)

    database_url: str = "postgresql+psycopg://dauphine:dauphine@127.0.0.1:5434/dauphine_ey"
    # Comma-separated addresses of the interfaces allowed to call the API from a browser.
    cors_origins: str = "http://localhost:5173,http://localhost:5174,http://localhost:5175,http://localhost:5180,http://localhost:5182"
    # Optional: everything except the AI routes works without a key.
    gemini_api_key: SecretStr | None = Field(default=None, validation_alias="GeminiApiKEy")
    # More Gemini keys, for the voice: the next one is asked for the same model and the same voice (D-53).
    # Useful only from other Google projects: the keys of one project share its limits.
    gemini_api_key_2: SecretStr | None = Field(default=None, validation_alias="dauph5")
    gemini_api_key_3: SecretStr | None = Field(default=None, validation_alias="dauph6")
    groq_api_key: SecretStr | None = Field(default=None, validation_alias="Groq")
    # More Groq keys. Useful only from other Groq organizations: the keys of one organization share its limits.
    groq_api_key_2: SecretStr | None = Field(default=None, validation_alias="Groq2")
    groq_api_key_3: SecretStr | None = Field(default=None, validation_alias="Groq3")
    # Optional, instead of the two keys above: our relay on Cloudflare, which holds them (scripts/online_ai.js).
    ai_relay_url: str = ""
    ai_relay_key: SecretStr | None = None
    # The order in which providers are asked, separated by commas (D-36). One without a key is skipped.
    ai_providers: str = "groq,gemini-lite,groq-second,gemini"
    # For all attempts at one provider. The longest wait for an answer is this, once per provider.
    ai_seconds_per_provider: float = Field(default=30, gt=0, le=120)
    # How long a provider is skipped after a quota error, when it does not say it itself.
    ai_quota_pause_seconds: float = Field(default=300, ge=0)
    # Proposed, the choice of model is open (Q-02).
    gemini_model: str = "gemini-3.8-flash"
    # Faster, with its own free limit. Asked before the one above, which has only about 20 free requests a day.
    gemini_lite_model: str = "gemini-3.5-flash-lite"
    # For one attempt. A temporary failure or an invalid answer is tried again, up to gemini_attempts in total.
    gemini_timeout_seconds: float = Field(default=30, gt=0, le=120)
    gemini_attempts: int = Field(default=2, ge=1, le=5)
    # Speech (D-40). One model and one voice: when a key has no quota left, the next key is asked.
    gemini_listening_model: str = "gemini-transcribe-1"
    gemini_speaking_model: str = "gemini-3.8-flash-tts"
    gemini_voice: str = "Leda"
    # Search in the published texts (D-45). Changing it makes the index again.
    gemini_embedding_model: str = "gemini-embedding-2"
    # Pictures of reviews (D-44). The second model is asked when the first one cannot answer.
    gemini_scanning_model: str = "gemini-3.5-flash-lite"
    gemini_second_scanning_model: str = "gemini-3.1-flash-lite"
    # False only to work without a key on a developer's computer: pictures are then published unchecked.
    image_scan: bool = True
    # The audio of the answers, without their text. The oldest are deleted above this number.
    speech_folder: Path = BACKEND_DIR / "data" / "speech"
    speech_files_kept: int = Field(default=500, ge=1)
    groq_model: str = "openai/gpt-oss-120b"
    # Asked when the first model has no quota left: Groq gives each model its own limit, with the same key.
    groq_second_model: str = "qwen/qwen3.8-27b"
    groq_timeout_seconds: float = Field(default=10, gt=0, le=120)
    groq_attempts: int = Field(default=2, ge=1, le=5)
    # "local" on a developer's computer. Any other value makes JWT_SECRET compulsory.
    environment: str = "local"
    # Signs the login tokens. Generate one with: python -c "import secrets; print(secrets.token_urlsafe(48))"
    jwt_secret: SecretStr | None = None
    access_token_minutes: int = Field(default=60, ge=1)
    # How many proxies in front of the API add the caller's address to X-Forwarded-For.
    # 0 ignores the header. See app/client_address.py.
    trusted_proxy_hops: int = Field(default=0, ge=0, le=5)
    # Shared with the sites on Cloudflare Pages (scripts/online_api.js), which give the address of the visitor.
    proxy_key: SecretStr | None = None

    # Review images. Without a bucket they go to a folder, in local development only (app/images/storage.py).
    image_folder: Path = BACKEND_DIR / "data" / "images"
    # True when the API is online from a computer that keeps its files (scripts/online.py). Most hosts lose them.
    image_folder_is_kept: bool = False
    s3_bucket: str = ""
    s3_endpoint: str = ""  # Empty for Amazon itself.
    s3_region: str = "auto"
    s3_access_key: SecretStr | None = None
    s3_secret_key: SecretStr | None = None

    @field_validator("database_url")
    @classmethod
    def use_the_installed_driver(cls, url: str) -> str:
        """Hosting providers give postgres:// or postgresql://, which would select a driver we do not have."""
        scheme, separator, rest = url.partition("://")
        return f"postgresql+psycopg://{rest}" if separator and scheme in ("postgres", "postgresql") else url

    @property
    def provider_order(self) -> list[str]:
        return list(dict.fromkeys(filter(None, (name.strip().lower() for name in self.ai_providers.split(",")))))

    @property
    def ai_configured(self) -> bool:
        return any(
            self.ai_key("gemini") if name.startswith("gemini") else self.groq_accounts for name in self.provider_order
        )

    @property
    def groq_accounts(self) -> list[str]:
        """The Groq keys there are, in the order they are used. The relay answers 403 for one it does not have."""
        return [account for account in ("groq", "groq2", "groq3") if self.ai_key(account)]

    @property
    def gemini_accounts(self) -> list[str]:
        """The Gemini keys there are, in the order they are used. The names are those of the relay."""
        return [account for account in ("gemini", "dauph5", "dauph6") if self.ai_key(account)]

    def ai_key(self, account: str) -> str | None:
        """`account` is gemini, dauph5, dauph6, groq, groq2 or groq3."""
        if self.ai_relay_url:
            secret = self.ai_relay_key
        else:
            secret = {
                "gemini": self.gemini_api_key,
                "dauph5": self.gemini_api_key_2,
                "dauph6": self.gemini_api_key_3,
                "groq": self.groq_api_key,
                "groq2": self.groq_api_key_2,
                "groq3": self.groq_api_key_3,
            }[account]
        return secret.get_secret_value().strip() if secret else None

    def ai_address(self, account: str) -> str | None:
        """None: the address of the provider itself."""
        return f"{self.ai_relay_url.rstrip('/')}/ai/{account}" if self.ai_relay_url else None

    @property
    def signing_secret(self) -> str:
        secret = self.jwt_secret.get_secret_value() if self.jwt_secret else ""
        return secret or LOCAL_JWT_SECRET

    @model_validator(mode="after")
    def refuse_unknown_provider(self) -> "Settings":
        if not self.provider_order or set(self.provider_order) - {"gemini", "gemini-lite", "groq", "groq-second"}:
            raise ValueError("AI_PROVIDERS must list groq, groq-second, gemini-lite or gemini, separated by commas.")
        return self

    @model_validator(mode="after")
    def refuse_incomplete_storage(self) -> "Settings":
        keys = (self.s3_access_key, self.s3_secret_key)
        if self.s3_bucket and not all(key and key.get_secret_value() for key in keys):
            raise ValueError("S3_BUCKET also needs S3_ACCESS_KEY and S3_SECRET_KEY.")
        return self

    @model_validator(mode="after")
    def refuse_weak_secret_outside_local(self) -> "Settings":
        if self.environment.lower() != "local" and (
            self.signing_secret == LOCAL_JWT_SECRET or len(self.signing_secret) < 32
        ):
            raise ValueError("Set JWT_SECRET to a random value of at least 32 characters (ENVIRONMENT is not local).")
        return self

    @model_validator(mode="after")
    def refuse_local_settings_outside_local(self) -> "Settings":
        if self.environment.lower() == "local":
            return self
        origins = [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]
        if "cors_origins" not in self.model_fields_set or not origins or any("*" in origin for origin in origins):
            raise ValueError(
                "Set CORS_ORIGINS to the addresses of the interfaces, without * (ENVIRONMENT is not local)."
            )
        if not self.image_scan:
            raise ValueError("IMAGE_SCAN cannot be turned off (ENVIRONMENT is not local).")
        if make_url(self.database_url).password in (None, "", LOCAL_DATABASE_PASSWORD):
            raise ValueError(
                "Set DATABASE_URL with a password other than the development one (ENVIRONMENT is not local)."
            )
        return self


settings = Settings()
