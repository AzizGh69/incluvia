"""The only place that calls Gemini. Everything else asks for a Pydantic model and gets one, or AiUnavailable.

The AI has no tools: it can only return text that fits the model. It cannot read or change the database.
"""

import logging
import time
from collections.abc import Callable
from functools import lru_cache
from typing import Any, Protocol

from pydantic import BaseModel, ValidationError

from app.config import settings
from app.errors import ApiError

log = logging.getLogger(__name__)

# Not 429: a quota is not free again after a second, and a new attempt would use it up further.
RETRY_STATUSES = {408, 500, 502, 503, 504, 529}


class AiUnavailable(ApiError):
    """Answered as 503. The cause is in the log, never in the answer."""

    def __init__(self) -> None:
        super().__init__(503, "ai_unavailable", "The AI is not available. The rest of the app still works.")


class AiClient(Protocol):
    def generate[Output: BaseModel](
        self, *, instructions: str, data: str, output: type[Output], check: Callable[[Output], None] | None = None
    ) -> Output:
        """Returns a valid `output`, or raises AiUnavailable. `check` raises ValueError to refuse an answer."""
        ...


class GeminiClient:
    def __init__(self, api_key: str | None, model: str, timeout_seconds: float, attempts: int, sdk: Any = None):
        self.api_key = api_key
        self.model = model
        self.timeout_seconds = timeout_seconds
        self.attempts = attempts
        self._sdk = sdk

    def _connect(self) -> Any:
        if self._sdk is None:
            # Imported here, so a problem with the library cannot stop the rest of the API.
            from google import genai
            from google.genai import types

            self._sdk = genai.Client(
                api_key=self.api_key,
                http_options=types.HttpOptions(
                    timeout=int(self.timeout_seconds * 1000),
                    # Attempts are counted here, in one place.
                    retry_options=types.HttpRetryOptions(attempts=1),
                ),
            )
        return self._sdk

    def generate[Output: BaseModel](
        self, *, instructions: str, data: str, output: type[Output], check: Callable[[Output], None] | None = None
    ) -> Output:
        if not self.api_key:
            log.warning("Gemini is not configured: GeminiApiKEy is empty")
            raise AiUnavailable()
        for attempt in range(1, self.attempts + 1):
            if attempt > 1:
                time.sleep(attempt - 1)
            try:
                answer = self._connect().interactions.create(
                    model=self.model,
                    system_instruction=instructions,
                    input=data,
                    response_format={
                        "type": "text",
                        "mime_type": "application/json",
                        "schema": output.model_json_schema(),
                    },
                    generation_config={"thinking_level": "low"},
                    # Google keeps interactions by default. Nothing about a visit should stay there.
                    store=False,
                    automatic_continuation=False,
                )
                if answer.status != "completed":
                    raise ValueError(f"unfinished answer ({answer.status})")
                result = output.model_validate_json(answer.output_text or "")
                if check:
                    check(result)
                return result
            # Error texts can contain the key or the conversation, so only the kind of error is logged.
            except (ValidationError, ValueError) as error:
                log.warning("Gemini attempt %s: invalid answer (%s)", attempt, type(error).__name__)
            except Exception as error:
                status = getattr(error, "status_code", None)
                log.warning("Gemini attempt %s: %s, status %s", attempt, type(error).__name__, status)
                if status is not None and status not in RETRY_STATUSES:
                    break
        raise AiUnavailable()


@lru_cache
def get_ai() -> AiClient:
    """The AI used by the routes. Tests replace it with a fake one."""
    key = settings.gemini_api_key.get_secret_value() if settings.gemini_api_key else None
    return GeminiClient(key, settings.gemini_model, settings.gemini_timeout_seconds, settings.gemini_attempts)
