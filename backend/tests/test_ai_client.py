"""The Gemini wrapper, with a fake Google library. Nothing here uses the network."""

import logging
from types import SimpleNamespace

import pytest
from pydantic import BaseModel

from app.ai import client as client_module
from app.ai.client import AiUnavailable, GeminiClient

KEY = "a-fake-key-for-tests"


class Answer(BaseModel):
    value: int


class StatusError(Exception):
    def __init__(self, status):
        super().__init__(f"error with {KEY} inside")
        self.status_code = status


def gemini(*answers, attempts=2, key=KEY):
    calls = []

    def create(**arguments):
        calls.append(arguments)
        answer = answers[len(calls) - 1]
        if isinstance(answer, Exception):
            raise answer
        text, status = answer if isinstance(answer, tuple) else (answer, "completed")
        return SimpleNamespace(output_text=text, status=status)

    sdk = SimpleNamespace(interactions=SimpleNamespace(create=create))
    return GeminiClient(key, "test-model", 1, attempts, sdk=sdk), calls


def ask(ai, **more):
    return ai.generate(instructions="rules", data="data", output=Answer, **more)


@pytest.fixture(autouse=True)
def no_waiting(monkeypatch):
    monkeypatch.setattr(client_module.time, "sleep", lambda _: None)


def test_returns_a_checked_model_and_stores_nothing_at_google():
    ai, calls = gemini('{"value": 3}')
    assert ask(ai).value == 3
    assert calls[0]["model"] == "test-model" and calls[0]["store"] is False
    assert calls[0]["response_format"]["schema"] == Answer.model_json_schema()
    assert calls[0]["system_instruction"] == "rules" and calls[0]["input"] == "data"


@pytest.mark.parametrize(
    "first",
    ["not json", '{"value": "x"}', "", None, ('{"value": 1', "incomplete"), StatusError(503), TimeoutError()],
    ids=["not json", "wrong type", "empty", "nothing", "cut", "503", "timeout"],
)
def test_tries_again_once_then_gives_up(first):
    ai, calls = gemini(first, '{"value": 3}')
    assert ask(ai).value == 3 and len(calls) == 2
    ai, calls = gemini(first, first, '{"value": 3}')
    with pytest.raises(AiUnavailable) as error:
        ask(ai)
    assert len(calls) == 2 and (error.value.status, error.value.code) == (503, "ai_unavailable")


@pytest.mark.parametrize("status", [400, 401, 403, 429])
def test_a_refused_key_or_a_used_up_quota_is_not_tried_again_and_the_key_never_logged(caplog, status):
    ai, calls = gemini(StatusError(status), '{"value": 3}')
    with caplog.at_level(logging.DEBUG), pytest.raises(AiUnavailable) as error:
        ask(ai)
    assert len(calls) == 1
    assert str(status) in caplog.text and KEY not in caplog.text and KEY not in str(error.value)


@pytest.mark.parametrize("key", [None, ""])
def test_missing_key(key):
    ai, calls = gemini('{"value": 3}', key=key)
    with pytest.raises(AiUnavailable):
        ask(ai)
    assert calls == []


def test_an_answer_refused_by_the_check_is_tried_again():
    def check(answer):
        if answer.value < 5:
            raise ValueError("too low")

    ai, calls = gemini('{"value": 3}', '{"value": 7}')
    assert ask(ai, check=check).value == 7 and len(calls) == 2


def test_an_answer_with_a_null_character_is_tried_again():
    """Such a text cannot be saved: a visit lost a message because of one."""

    class Text(BaseModel):
        value: str

    ai, calls = gemini('{"value": "lumi\\u0000re"}', '{"value": "lumière"}')
    assert ai.generate(instructions="rules", data="data", output=Text).value == "lumière"
    assert len(calls) == 2


def test_the_real_library_times_out(monkeypatch):
    """The real Google library, pointed at a local address that never answers."""
    import socket
    import time

    with socket.socket() as silent:
        silent.bind(("127.0.0.1", 0))
        silent.listen()
        monkeypatch.setenv("GOOGLE_GEMINI_BASE_URL", f"http://127.0.0.1:{silent.getsockname()[1]}")
        started = time.monotonic()
        with pytest.raises(AiUnavailable):
            ask(GeminiClient(KEY, "test-model", 0.5, 2))
        assert 0.9 < time.monotonic() - started < 10
