"""Speech to text and text to speech, both with Gemini (D-40).

A recording is sent, then dropped: nothing of it is kept, here or in Google's history (D-26). The audio of an answer is
kept in a folder, so that the same sentence is not paid for twice and plays at once.

Tunisian is not in Google's list of supported languages. It works, but Google does not promise it.
"""

import base64
import hashlib
import logging
import re
import tempfile
import time
from collections.abc import Iterable
from pathlib import Path
from typing import Any

from app.ai.cities import AREAS, CITIES
from app.ai.client import AiUnavailable, Reason, failure_reason, gemini_sdk
from app.ai.guidance import SPOKEN_TUNISIAN, VOICE_STYLES
from app.ai.languages import is_tunisian
from app.config import settings
from app.enums import Language

log = logging.getLogger(__name__)

MAX_AUDIO_BYTES = 5 * 1024 * 1024
# The types browsers record, with the name Gemini knows.
TYPES = {
    "audio/webm": "audio/webm", "video/webm": "audio/webm", "audio/ogg": "audio/ogg", "audio/mp4": "audio/m4a",
    "audio/x-m4a": "audio/m4a", "audio/mpeg": "audio/mp3", "audio/wav": "audio/wav", "audio/x-wav": "audio/wav",
    "audio/wave": "audio/wav",
}
# Google often answers with an error within a second, then works: one request in three on 2026-12-12.
LISTENING_ATTEMPTS = 4
# An answer takes about 1 second. The person is waiting, so a stuck attempt is given up early.
LISTENING_TIMEOUT_SECONDS = 10
LISTENING_SECONDS = 20  # No new attempt after this.
# Gemini accepts 1,000 words.
MAX_WORDS = 1000
# Letters of Persian and Urdu that look the same as the Arabic ones, and that Gemini sometimes writes.
_SAME_LETTERS = str.maketrans({"ہ": "ه", "ھ": "ه", "ی": "ي", "ک": "ك"})


class NothingHeard(Exception):
    pass


def _fail(model: str, error: Exception) -> Reason:
    """The text of the error is never logged: it could repeat what was said."""
    reason = failure_reason(error)
    log.warning("gemini (%s): %s (%s)", model, reason, type(error).__name__)
    return reason


def _is_english(answer: Any) -> bool:
    """Gemini names the language of each word. The most frequent one counts."""
    codes = [
        (getattr(note, "language_code", None) or "")[:2]
        for step in getattr(answer, "steps", None) or []
        for part in getattr(step, "content", None) or []
        for note in getattr(part, "annotations", None) or []
    ]
    return codes.count("en") > codes.count("fr")


def transcribe(
    audio: bytes, content_type: str, language: str | None, names: Iterable[str] = (), sdk: Any = None
) -> tuple[str, Language]:
    """`names` are the places of the map: Gemini then writes them as we do."""
    cities = [name for city, (_, _, arabic, _) in (CITIES | AREAS).items() for name in (city, arabic)]
    words = list(dict.fromkeys([*SPOKEN_TUNISIAN, *cities, *names]))[:MAX_WORDS]
    model = settings.gemini_listening_model
    client = sdk or gemini_sdk()
    started = time.monotonic()
    for attempt in range(1, LISTENING_ATTEMPTS + 1):
        try:
            answer = client.interactions.create(
                model=model,
                input=[{"type": "audio", "data": base64.b64encode(audio).decode(), "mime_type": TYPES[content_type]}],
                generation_config={"transcription_config": {"custom_vocabulary": words}},
                store=False,
                timeout=LISTENING_TIMEOUT_SECONDS,
            )
            break
        except Exception as error:
            reason = _fail(model, error)
            # A quota or a refusal would only happen again.
            late = time.monotonic() - started >= LISTENING_SECONDS
            if reason not in ("outage", "timeout") or late or attempt == LISTENING_ATTEMPTS:
                raise AiUnavailable(reason) from None
    text = (answer.output_text or "").translate(_SAME_LETTERS).strip()
    if not text:
        raise NothingHeard
    if language:
        return text, Language(language)
    arabic, latin = len(re.findall(r"[؀-ۿ]", text)), len(re.findall(r"[a-zA-ZÀ-ÿ]", text))
    if arabic > latin:
        return text, Language.DERJA_ARABIC_SCRIPT if is_tunisian(text) else Language.ARABIC
    return text, Language.ENGLISH if _is_english(answer) else Language.FRENCH


def _saved_as(text: str, style: str) -> Path:
    """The name says nothing about the text."""
    key = "\n".join((settings.gemini_voice, style, text))
    return settings.speech_folder / f"{hashlib.sha256(key.encode()).hexdigest()}.mp3"


def _save(path: Path, audio: bytes) -> None:
    """A full disk must not stop the reading: the audio is then only sent."""
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(dir=path.parent, suffix=".part", delete=False) as file:
            file.write(audio)
        Path(file.name).replace(path)  # In one step, so nobody reads half a file.
        saved = sorted(path.parent.glob("*.mp3"), key=lambda item: item.stat().st_mtime, reverse=True)
        for old in saved[settings.speech_files_kept :]:
            old.unlink(missing_ok=True)
    except OSError as error:
        log.warning("speech not saved (%s)", type(error).__name__)


def speak(text: str, language: Language, sdk: Any = None) -> bytes:
    """MP3 audio. The second model has its own limit, and the same voice."""
    text = " ".join(text.split())
    style = VOICE_STYLES[language]
    path = _saved_as(text, style)
    if path.is_file():
        return path.read_bytes()
    client = sdk or gemini_sdk()
    reason: Reason = "outage"
    for model in (settings.gemini_speaking_model, settings.gemini_second_speaking_model):
        try:
            answer = client.interactions.create(
                model=model,
                input=[{
                    "type": "user_input",
                    "content": [{
                        "type": "text",
                        "text": text,
                        "annotations": [{"type": "speech_metadata", "style": style}],
                    }],
                }],
                response_format={"type": "audio", "mime_type": "audio/mp3"},
                generation_config={"speech_config": [{"voice": settings.gemini_voice}]},
                store=False,
                timeout=settings.gemini_timeout_seconds,
            )
            audio = base64.b64decode(answer.output_audio.data) if answer.output_audio else b""
        except Exception as error:
            reason = _fail(model, error)
            continue
        if audio:
            _save(path, audio)
            return audio
        reason = "invalid_answer"
        log.warning("gemini (%s): no audio", model)
    raise AiUnavailable(reason)
