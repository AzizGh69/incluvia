"""The only place that calls an AI provider. Everything else asks for a Pydantic model and gets one, or AiUnavailable.

Providers are tried in the order of the setting AI_PROVIDERS (D-36): when one cannot answer, the next one is asked.
The AI has no tools: it can only return text that fits the model. It cannot read or change the database.
"""

import logging
import socket
import time
from collections.abc import Callable
from functools import lru_cache
from typing import Any, Literal, Protocol

import httpx
from pydantic import BaseModel

from app.config import settings
from app.errors import ApiError

log = logging.getLogger(__name__)

# Not 429: a quota is not free again after a second, and a new attempt would use it up further.
RETRY_STATUSES = {408, 500, 502, 503, 504, 529}
# A new attempt with less time than this would almost surely fail.
SHORTEST_ATTEMPT_SECONDS = 3
LONGEST_QUOTA_PAUSE_SECONDS = 3600

# Errors of Groq when its model wrote something unusable, although the request was right: worth another attempt.
GROQ_UNREADABLE = {"json_validate_failed", "output_parse_failed", "tool_use_failed"}

Reason = Literal["not_configured", "quota", "timeout", "outage", "invalid_answer", "refused"]


class AiUnavailable(ApiError):
    """Answered as 503. The cause is in the log, never in the answer."""

    def __init__(self, reason: Reason = "outage", retry_after: float | None = None) -> None:
        super().__init__(503, "ai_unavailable", "The AI is not available. The rest of the app still works.")
        self.reason = reason
        self.retry_after = retry_after  # Seconds, only when the provider said it.


class AiClient(Protocol):
    def generate[Output: BaseModel](
        self, *, instructions: str, data: str, output: type[Output], check: Callable[[Output], None] | None = None
    ) -> Output:
        """Returns a valid `output`, or raises AiUnavailable. `check` raises ValueError to refuse an answer."""
        ...


def failure_reason(error: Exception) -> Reason:
    # The Google library calls it `code`.
    status = getattr(error, "status_code", None) or getattr(error, "code", None)
    status = status if isinstance(status, int) else None
    if status == 429:
        return "quota"
    if status in (408, 504) or (status is None and "timeout" in type(error).__name__.lower()):
        return "timeout"
    if _error_code(error) in GROQ_UNREADABLE:
        return "invalid_answer"
    return "outage" if status is None or status in RETRY_STATUSES else "refused"


def _error_code(error: Exception) -> str | None:
    body = getattr(error, "body", None)
    details = body.get("error", body) if isinstance(body, dict) else None
    return details.get("code") if isinstance(details, dict) else None


def seconds_to_wait(error: Exception) -> float | None:
    headers = getattr(getattr(error, "response", None), "headers", None) or getattr(error, "headers", None) or {}
    try:
        return float(headers.get("retry-after"))
    except (TypeError, ValueError, AttributeError):
        return None


class ProviderClient:
    """What every provider has in common: limited attempts, limited time, checked answers and safe logs."""

    name: str
    key_setting: str
    account: str = ""  # Which key is used, for a provider that can have several.

    def __init__(
        self,
        api_key: str | None,
        model: str,
        timeout_seconds: float,
        attempts: int,
        total_seconds: float | None = None,
        sdk: Any = None,
    ):
        self.api_key = api_key
        self.model = model
        self.timeout_seconds = timeout_seconds  # For one attempt.
        self.attempts = attempts
        self.total_seconds = total_seconds  # For all attempts together.
        self._sdk = sdk

    @property
    def label(self) -> str:
        """For the log: the name, and which key when it is not the first one. Never the key itself."""
        return f"{self.name} with {self.account}" if self.account not in ("", "groq") else self.name

    def _connect(self) -> Any:
        raise NotImplementedError

    def _ask(self, instructions: str, data: str, output: type[BaseModel], seconds: float) -> str:
        """The text of the answer. Raises ValueError if it is not finished."""
        raise NotImplementedError

    def generate[Output: BaseModel](
        self, *, instructions: str, data: str, output: type[Output], check: Callable[[Output], None] | None = None
    ) -> Output:
        if not self.api_key:
            log.warning("%s is not configured: %s is empty", self.name, self.key_setting)
            raise AiUnavailable("not_configured")
        started = time.monotonic()
        reason: Reason = "outage"
        retry_after = None
        for attempt in range(1, self.attempts + 1):
            pause = attempt - 1
            seconds = self.timeout_seconds
            if self.total_seconds is not None:
                seconds = min(seconds, self.total_seconds - (time.monotonic() - started) - pause)
                if attempt > 1 and seconds < SHORTEST_ATTEMPT_SECONDS:
                    break
            if pause:
                time.sleep(pause)
            try:
                text = self._ask(instructions, data, output, seconds)
                # Seen with Tunisian: a broken accent becomes a null character, that the database refuses.
                if "\\u0000" in text or "\x00" in text:
                    raise ValueError("null character")
                result = output.model_validate_json(text)
                if check:
                    check(result)
                return result
            # Error texts can contain the key or the conversation, so only the kind of error is logged.
            except ValueError as error:  # Includes the errors of Pydantic.
                reason = "invalid_answer"
                self._log_failure(attempt, reason, error)
            except Exception as error:
                reason, retry_after = failure_reason(error), seconds_to_wait(error)
                self._log_failure(attempt, reason, error)
                if reason in ("quota", "refused"):
                    break
        raise AiUnavailable(reason, retry_after)

    def _log_failure(self, attempt: int, reason: Reason, error: Exception) -> None:
        status = getattr(error, "status_code", None)
        log.warning(
            "%s (%s) attempt %s: %s (%s, status %s, code %s)",
            self.label, self.model, attempt, reason, type(error).__name__, status, _error_code(error),
        )


class EveryAddress(httpx.HTTPTransport):
    """Tries the other addresses of a site when one cuts the connection. The library stops at the first that opens.

    Some networks cut the encrypted connection to one address of Cloudflare only. Nothing was sent at that moment, so a
    new attempt cannot ask twice. The certificate is still checked against the name of the site.
    """

    def __init__(self) -> None:
        super().__init__()
        self._works: dict[str, str] = {}

    def handle_request(self, request: httpx.Request) -> httpx.Response:
        name, url = request.url.host, request.url
        if name not in self._works:
            try:
                return super().handle_request(request)
            except httpx.ConnectError:
                log.warning("%s: connection cut, trying its other addresses", name)
        try:
            found = [place[4][0] for place in socket.getaddrinfo(name, url.port or 443, type=socket.SOCK_STREAM)]
        except OSError as error:
            raise httpx.ConnectError(str(error), request=request) from error
        for address in dict.fromkeys([self._works.get(name, found[0]), *found]):
            request.url = url.copy_with(host=address)
            request.extensions = request.extensions | {"sni_hostname": name}
            try:
                answer = super().handle_request(request)
                self._works[name] = address
                return answer
            except (httpx.ConnectError, httpx.ConnectTimeout) as error:
                last = error
            finally:
                request.url = url
        self._works.pop(name, None)
        raise last


def _relay_http(seconds: float) -> httpx.Client | None:
    """For our relay only. None: the library connects by itself."""
    return httpx.Client(transport=EveryAddress(), timeout=seconds) if settings.ai_relay_url else None


class GeminiClient(ProviderClient):
    name = "gemini"
    key_setting = "GeminiApiKEy"
    api_version: str | None = None  # The default of the library.

    def _connect(self) -> Any:
        if self._sdk is None:
            # Imported here, so a problem with the library cannot stop the rest of the API.
            from google import genai
            from google.genai import types

            # At debug level the library writes whole requests, so conversations, in the log.
            logging.getLogger("google_genai").setLevel(logging.WARNING)
            self._sdk = genai.Client(
                api_key=self.api_key,
                http_options=types.HttpOptions(
                    base_url=settings.ai_address(self.account or "gemini"),
                    api_version=self.api_version,
                    timeout=int(self.timeout_seconds * 1000),
                    httpx_client=_relay_http(self.timeout_seconds),
                    # Attempts are counted in ProviderClient, in one place.
                    retry_options=types.HttpRetryOptions(attempts=1),
                ),
            )
        return self._sdk

    def _ask(self, instructions: str, data: str, output: type[BaseModel], seconds: float) -> str:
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
            timeout=seconds,
        )
        if answer.status != "completed":
            raise ValueError("unfinished answer")
        return answer.output_text or ""


# Groq guarantees the schema ("strict") only for some models. The others may return an invalid answer, which is
# refused here like any other. List: https://console.groq.com/docs/structured-outputs
GROQ_STRICT_MODELS = {"openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.8-27b"}
# Includes the hidden reasoning. The audit AI uses less than 1,000. Groq refused requests when this was higher: it seems
# to count it as used when it accepts a request, and the limit is 8,000 tokens a minute.
GROQ_MAX_ANSWER_TOKENS = 2048


def strict_schema(output: type[BaseModel]) -> dict[str, Any]:
    """The JSON schema in the form Groq asks for: every field required, and no other field allowed.

    References are replaced by what they point to, so a model that contains itself is not possible. Limits such as
    minimum are left out because Groq does not say that it accepts them: Pydantic checks them in the answer.
    """
    schema = output.model_json_schema()
    definitions = schema.pop("$defs", {})

    def convert(part: dict[str, Any]) -> dict[str, Any]:
        if "$ref" in part:
            part = definitions[part["$ref"].rsplit("/", 1)[-1]] | {k: v for k, v in part.items() if k != "$ref"}
        kept = {key: part[key] for key in ("type", "enum", "const", "description") if key in part}
        if "properties" in part:
            kept["properties"] = {name: convert(field) for name, field in part["properties"].items()}
            kept["required"] = list(part["properties"])
            kept["additionalProperties"] = False
        if "items" in part:
            kept["items"] = convert(part["items"])
        if "anyOf" in part:
            kept["anyOf"] = [convert(option) for option in part["anyOf"]]
        return kept

    return convert(schema)


class GroqClient(ProviderClient):
    name = "groq"
    key_setting = "Groq"
    account = "groq"

    def _connect(self) -> Any:
        if self._sdk is None:
            import groq

            # At debug level the library writes whole requests, so conversations, in the log.
            logging.getLogger("groq").setLevel(logging.WARNING)
            # Attempts are counted in ProviderClient, in one place.
            self._sdk = groq.Groq(
                api_key=self.api_key,
                base_url=settings.ai_address(self.account),
                http_client=_relay_http(self.timeout_seconds),
                timeout=self.timeout_seconds,
                max_retries=0,
            )
        return self._sdk

    def _ask(self, instructions: str, data: str, output: type[BaseModel], seconds: float) -> str:
        reasoning: dict[str, Any] = {}
        # Little reasoning, as for Gemini, and never returned.
        if self.model.startswith("openai/gpt-oss"):
            reasoning = {"reasoning_effort": "low", "include_reasoning": False}
        elif self.model.startswith("qwen/"):
            reasoning = {"reasoning_effort": "low", "reasoning_format": "hidden"}
        answer = self._connect().chat.completions.create(
            model=self.model,
            messages=[{"role": "system", "content": instructions}, {"role": "user", "content": data}],
            response_format={
                "type": "json_schema",
                "json_schema": {
                    "name": output.__name__,
                    "strict": self.model in GROQ_STRICT_MODELS,
                    "schema": strict_schema(output),
                },
            },
            max_completion_tokens=GROQ_MAX_ANSWER_TOKENS,
            timeout=seconds,
            **reasoning,
        )
        if not answer.choices or answer.choices[0].finish_reason != "stop":
            raise ValueError("unfinished answer")
        return answer.choices[0].message.content or ""


class FailoverClient:
    """Asks the providers in order until one gives a valid answer. Providers without a key are left out.

    After a quota error, a provider is skipped for a while, so that each message does not wait for it again. This is
    kept in memory, by one process.

    A provider can be there several times, with different keys. The next key is asked only after a quota error or a
    refused key: after a timeout or an outage it would fail in the same way, and make the visitor wait longer.
    """

    def __init__(self, providers: list[ProviderClient], quota_pause_seconds: float):
        self.providers = [provider for provider in providers if provider.api_key]
        self.quota_pause_seconds = quota_pause_seconds
        self._skipped_until: dict[tuple[str, str], float] = {}

    def generate[Output: BaseModel](
        self, *, instructions: str, data: str, output: type[Output], check: Callable[[Output], None] | None = None
    ) -> Output:
        if not self.providers:
            log.warning("No AI provider is configured")
            raise AiUnavailable("not_configured")
        reason: Reason = "quota"
        failed: set[str] = set()  # Another key would not help these.
        for provider in self.providers:
            if provider.name in failed:
                continue
            if time.monotonic() < self._skipped_until.get((provider.name, provider.account), 0):
                log.info("%s (%s) skipped: quota", provider.label, provider.model)
                continue
            try:
                result = provider.generate(instructions=instructions, data=data, output=output, check=check)
                log.info("%s (%s) answered", provider.label, provider.model)
                return result
            except AiUnavailable as error:
                reason = error.reason
                if reason == "quota":
                    pause = self.quota_pause_seconds if error.retry_after is None else max(error.retry_after, 1)
                    until = time.monotonic() + min(pause, LONGEST_QUOTA_PAUSE_SECONDS)
                    self._skipped_until[provider.name, provider.account] = until
                elif reason != "refused":
                    failed.add(provider.name)
        raise AiUnavailable(reason)


@lru_cache
def _speech_client(account: str, key: str) -> GeminiClient:
    client = GeminiClient(key, settings.gemini_listening_model, settings.gemini_timeout_seconds, 1)
    client.account = account
    client.api_version = "v1beta"  # The voice models are not found elsewhere.
    return client


def gemini_sdk(account: str = "gemini") -> Any:
    """For speech, which does not go through `generate`. The client is kept: the library closes one nobody holds."""
    key = settings.ai_key(account)
    if not key:
        log.warning("Speech is not configured: no Gemini key")
        raise AiUnavailable("not_configured")
    return _speech_client(account, key)._connect()


def provider_client(
    name: str, model: str | None = None, attempts: int | None = None, account: str = "groq"
) -> ProviderClient:
    """One provider alone, without failover. The evaluation script uses it to measure a chosen model.

    `account` chooses the key of Groq. Gemini has only one.
    """
    if name in ("gemini", "gemini-lite"):
        client = GeminiClient(
            settings.ai_key("gemini"),
            model or (settings.gemini_lite_model if name == "gemini-lite" else settings.gemini_model),
            settings.gemini_timeout_seconds,
            attempts or settings.gemini_attempts,
            settings.ai_seconds_per_provider,
        )
        client.name = name  # Google also counts its limits per model.
        return client
    client = GroqClient(
        settings.ai_key(account),
        model or (settings.groq_second_model if name == "groq-second" else settings.groq_model),
        settings.groq_timeout_seconds,
        attempts or settings.groq_attempts,
        settings.ai_seconds_per_provider,
    )
    client.name = name  # Groq counts its limits per model, so a quota error of one model does not stop the other.
    client.account = account
    client.key_setting = account.capitalize()
    return client


@lru_cache
def get_ai() -> AiClient:
    """The AI used by the routes. Tests replace it with a fake one."""
    providers = []
    for name in settings.provider_order:
        if name.startswith("groq"):
            providers += [provider_client(name, account=account) for account in settings.groq_accounts]
        else:
            providers.append(provider_client(name))
    return FailoverClient(providers, settings.ai_quota_pause_seconds)
