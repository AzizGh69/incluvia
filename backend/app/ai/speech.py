"""Speech to text with Groq's Whisper. The recording is sent, then dropped: nothing is kept (D-26).

Whisper knows Arabic, not Tunisian. Tunisian speech comes back in Arabic letters and must be corrected by the person.
"""

import logging
import re
from typing import Any

from app.ai.client import AiUnavailable, failure_reason, groq_sdk
from app.ai.languages import is_tunisian
from app.config import settings
from app.enums import Language

log = logging.getLogger(__name__)

MAX_AUDIO_BYTES = 5 * 1024 * 1024
TYPES = {
    "audio/webm": "webm", "video/webm": "webm", "audio/ogg": "ogg", "audio/mp4": "mp4", "audio/x-m4a": "m4a",
    "audio/mpeg": "mp3", "audio/wav": "wav", "audio/x-wav": "wav", "audio/wave": "wav",
}
# Whisper invents a sentence when nobody speaks. Above this, the part is taken as silence.
SILENCE = 0.6


class NothingHeard(Exception):
    pass


def _value(part: Any, name: str) -> Any:
    return part.get(name) if isinstance(part, dict) else getattr(part, name, None)


def transcribe(audio: bytes, content_type: str, language: str | None, sdk: Any = None) -> tuple[str, Language]:
    spoken = {"aeb-Arab": "ar", "aeb-Latn": "ar"}.get(language or "", language)
    try:
        client = sdk or groq_sdk()
        result = client.audio.transcriptions.create(
            file=(f"recording.{TYPES[content_type]}", audio),
            model=settings.groq_speech_model,
            response_format="verbose_json",
            temperature=0,
            timeout=settings.groq_timeout_seconds * 2,
            **({"language": spoken} if spoken else {}),
        )
    except AiUnavailable:
        raise
    except Exception as error:  # The text of the error is never logged: it could repeat what was said.
        reason = failure_reason(error)
        log.warning("groq (%s) transcription: %s (%s)", settings.groq_speech_model, reason, type(error).__name__)
        raise AiUnavailable(reason) from None
    segments = _value(result, "segments") or []
    if segments:
        text = "".join(_value(s, "text") or "" for s in segments if (_value(s, "no_speech_prob") or 0) < SILENCE)
    else:
        text = _value(result, "text") or ""
    text = text.strip()
    if not text:
        raise NothingHeard
    if language:
        return text, Language(language)
    if re.search(r"[؀-ۿ]", text):
        return text, Language.DERJA_ARABIC_SCRIPT if is_tunisian(text) else Language.ARABIC
    heard = str(_value(result, "language") or "").lower()
    return text, Language.ENGLISH if heard in ("english", "en") else Language.FRENCH
