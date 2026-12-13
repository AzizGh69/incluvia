"""Groq and the switch from one AI provider to the next, with fake providers. Nothing here leaves this computer."""

import json
import logging
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer
from types import SimpleNamespace

import httpx
import pytest
from pydantic import BaseModel, Field, SecretStr, ValidationError

from app.ai import client as client_module
from app.ai.audit import ChatTurn, ScoreSheet
from app.ai.client import AiUnavailable, EveryAddress, FailoverClient, GeminiClient, GroqClient, get_ai, strict_schema
from app.config import Settings, settings
from app.main import app
from tests.helpers import chat_turn

GEMINI_KEY = "fake-gemini-key"
GROQ_KEY = "fake-groq-key"
CONVERSATION = "two steps at the door"
GOOD = '{"value": 3}'


class Answer(BaseModel):
    value: int


class ProviderError(Exception):
    """Contains the key and the conversation, as a real error can."""

    def __init__(self, status=None, headers=None, body=None):
        super().__init__(f"{GEMINI_KEY} {GROQ_KEY} {CONVERSATION}")
        self.status_code = status
        self.response = SimpleNamespace(headers=headers or {})
        self.body = body


class ReadTimeout(Exception):
    pass


class Clock:
    def __init__(self):
        self.now = 1000.0

    def monotonic(self):
        return self.now

    def sleep(self, seconds):
        self.now += seconds


@pytest.fixture(autouse=True)
def clock(monkeypatch):
    clock = Clock()
    monkeypatch.setattr(client_module, "time", clock)
    return clock


def library(answers, calls, shape):
    def create(**arguments):
        calls.append(arguments)
        answer = answers.pop(0)
        if callable(answer):
            answer = answer()
        if isinstance(answer, Exception):
            raise answer
        return shape(answer)

    return create


def gemini(*answers, key=GEMINI_KEY, attempts=2, total=30):
    calls = []
    create = library(list(answers), calls, lambda text: SimpleNamespace(output_text=text, status="completed"))
    sdk = SimpleNamespace(interactions=SimpleNamespace(create=create))
    return GeminiClient(key, "gemini-test", 30, attempts, total, sdk=sdk), calls


def groq(*answers, key=GROQ_KEY, model="openai/gpt-oss-120b", attempts=2):
    calls = []

    def shape(answer):
        text, finish = answer if isinstance(answer, tuple) else (answer, "stop")
        return SimpleNamespace(choices=[SimpleNamespace(message=SimpleNamespace(content=text), finish_reason=finish)])

    sdk = SimpleNamespace(chat=SimpleNamespace(completions=SimpleNamespace(create=library(list(answers), calls, shape))))
    return GroqClient(key, model, 20, attempts, 30, sdk=sdk), calls


def ask(ai, **more):
    return ai.generate(instructions="rules", data=CONVERSATION, output=Answer, **more)


# Groq alone


def test_groq_is_asked_for_a_strict_answer_without_tools():
    ai, calls = groq(GOOD)
    assert ask(ai).value == 3
    [call] = calls
    assert call["model"] == "openai/gpt-oss-120b" and call["timeout"] == 20
    assert call["messages"] == [{"role": "system", "content": "rules"}, {"role": "user", "content": CONVERSATION}]
    assert call["response_format"]["type"] == "json_schema" and call["response_format"]["json_schema"]["strict"] is True
    assert "tools" not in call


def test_strict_is_not_asked_from_a_model_without_it():
    ai, calls = groq(GOOD, model="another/model")
    assert ask(ai).value == 3
    assert calls[0]["response_format"]["json_schema"]["strict"] is False


@pytest.mark.parametrize("output", [ChatTurn, ScoreSheet])
def test_strict_schema_follows_the_rules_of_groq(output):
    def check(part):
        if isinstance(part, list):
            for item in part:
                check(item)
        if isinstance(part, dict):
            if part.get("type") == "object":
                assert part["additionalProperties"] is False and part["required"] == list(part["properties"])
                for field in part["properties"].values():
                    check(field)
            else:
                assert not {"$ref", "$defs", "title", "default", "minimum", "maximum"} & set(part)
                check(part.get("items"))
                check(part.get("anyOf"))

    schema = strict_schema(output)
    check(schema)
    assert list(schema["properties"]) == list(output.model_fields)


def test_strict_schema_keeps_values_descriptions_and_optional_fields():
    finding = strict_schema(ChatTurn)["properties"]["findings"]["items"]["properties"]
    assert finding["result"]["enum"] == ["met", "partly_met", "not_met", "not_applicable"]
    assert [option["type"] for option in finding["service_dogs_accepted"]["anyOf"]] == ["boolean", "null"]
    assert finding["quote"]["description"]

    class WithDefault(BaseModel):
        title: str | None = None

    assert strict_schema(WithDefault)["required"] == ["title"]


def test_limits_left_out_of_the_schema_are_still_checked():
    class Limited(BaseModel):
        value: float = Field(ge=0, le=10)

    ai, calls = groq('{"value": 11}', '{"value": 9}')
    assert ai.generate(instructions="", data="", output=Limited).value == 9 and len(calls) == 2


@pytest.mark.parametrize(
    "first",
    [
        "not json", "", None, '{"value": "x"}', ('{"value": 1', "length"), ReadTimeout(),
        ProviderError(503), ProviderError(400, body={"error": {"code": "json_validate_failed"}}),
    ],
    ids=["not json", "empty", "nothing", "wrong type", "cut", "timeout", "503", "refused by Groq's own check"],
)
def test_groq_tries_again_once(first):
    ai, calls = groq(first, GOOD)
    assert ask(ai).value == 3 and len(calls) == 2


@pytest.mark.parametrize("status", [400, 401, 403, 404, 413, 429])
def test_groq_does_not_repeat_a_refused_request(status):
    ai, calls = groq(ProviderError(status), GOOD)
    with pytest.raises(AiUnavailable) as error:
        ask(ai)
    assert len(calls) == 1 and error.value.reason == ("quota" if status == 429 else "refused")


# Switching


@pytest.mark.parametrize(
    ("failures", "calls_expected"),
    [
        ([ProviderError(429)], 1),
        ([ReadTimeout(), ReadTimeout()], 2),
        ([ProviderError(503), ProviderError(503)], 2),
        ([ConnectionError(), ConnectionError()], 2),
        (["not json", '{"value": "x"}'], 2),
        ([ProviderError(401)], 1),
    ],
    ids=["quota", "timeout", "outage", "no connection", "invalid twice", "refused key"],
)
def test_each_failure_moves_to_the_next_provider(failures, calls_expected):
    first, first_calls = gemini(*failures)
    second, second_calls = groq(GOOD)
    assert ask(FailoverClient([first, second], 300)).value == 3
    assert (len(first_calls), len(second_calls)) == (calls_expected, 1)


def test_an_answer_refused_by_the_check_moves_to_the_next_provider():
    def check(answer):
        if answer.value < 5:
            raise ValueError(CONVERSATION)

    first, _ = gemini(GOOD, GOOD)
    second, _ = groq('{"value": 7}')
    assert ask(FailoverClient([first, second], 300), check=check).value == 7


def test_the_second_provider_is_not_called_when_the_first_answers():
    first, _ = gemini(GOOD)
    second, calls = groq(GOOD)
    ask(FailoverClient([first, second], 300))
    assert calls == []


def test_the_order_can_change():
    first, calls = gemini(GOOD)
    second, _ = groq('{"value": 8}')
    assert ask(FailoverClient([second, first], 300)).value == 8 and calls == []


def test_after_a_quota_error_the_provider_is_skipped_for_a_while(clock):
    first, first_calls = gemini(ProviderError(429), '{"value": 1}')
    second, second_calls = groq(GOOD, GOOD)
    ai = FailoverClient([first, second], 300)
    ask(ai)
    clock.now += 299
    assert ask(ai).value == 3
    assert (len(first_calls), len(second_calls)) == (1, 2)
    clock.now += 2
    assert ask(ai).value == 1 and len(second_calls) == 2


@pytest.mark.parametrize(
    ("told", "pause"), [("12", 12), ("0", 1), ("999999", 3600), ("tomorrow", 300)], ids=["12 s", "0", "too long", "unclear"]
)
def test_the_pause_follows_what_the_provider_says(clock, told, pause):
    first, calls = gemini(ProviderError(429, headers={"retry-after": told}), '{"value": 1}')
    second, _ = groq(GOOD, GOOD)
    ai = FailoverClient([first, second], 300)
    ask(ai)
    clock.now += pause - 0.5
    ask(ai)
    assert len(calls) == 1
    clock.now += 1
    assert ask(ai).value == 1


def groq_key(account, *answers):
    ai, calls = groq(*answers)
    ai.account = account
    return ai, calls


@pytest.mark.parametrize("failure", [ProviderError(429), ProviderError(401)], ids=["quota", "refused key"])
def test_the_next_key_is_asked_after_a_quota_error_or_a_refused_key(failure, caplog):
    first, _ = groq_key("groq", failure)
    second, _ = groq_key("groq2", GOOD)
    last, last_calls = gemini(GOOD)
    with caplog.at_level(logging.INFO):
        assert ask(FailoverClient([first, second, last], 300)).value == 3
    assert last_calls == [] and "groq with groq2" in caplog.text and GROQ_KEY not in caplog.text


def test_each_key_has_its_own_pause(clock):
    first, first_calls = groq_key("groq", ProviderError(429, headers={"retry-after": "10"}), GOOD)
    second, second_calls = groq_key("groq2", GOOD, ProviderError(429, headers={"retry-after": "100"}))
    last, last_calls = gemini(GOOD)
    ai = FailoverClient([first, second, last], 300)
    ask(ai)
    ask(ai)
    assert (len(first_calls), len(second_calls), len(last_calls)) == (1, 2, 1)
    clock.now += 11
    ask(ai)
    assert (len(first_calls), len(second_calls), len(last_calls)) == (2, 2, 1)


@pytest.mark.parametrize("failure", [ProviderError(503), ReadTimeout(), "not json"], ids=["outage", "timeout", "invalid"])
def test_another_key_is_not_asked_when_it_would_not_help(failure):
    first, _ = groq_key("groq", failure, failure)
    second, second_calls = groq_key("groq2", GOOD)
    last, _ = gemini('{"value": 9}')
    assert ask(FailoverClient([first, second, last], 300)).value == 9 and second_calls == []


def test_only_a_quota_error_skips_the_provider_next_time():
    first, calls = gemini(ProviderError(503), ProviderError(503), '{"value": 1}')
    second, _ = groq(GOOD)
    ai = FailoverClient([first, second], 300)
    ask(ai)
    assert ask(ai).value == 1 and len(calls) == 3


def test_when_all_fail_the_answer_is_the_usual_503():
    first, _ = gemini(ProviderError(429))
    second, _ = groq(ProviderError(429, headers={"retry-after": "20"}))
    ai = FailoverClient([first, second], 300)
    for _ in range(2):  # The second time, both are skipped and nothing is called.
        with pytest.raises(AiUnavailable) as error:
            ask(ai)
        assert (error.value.status, error.value.code) == (503, "ai_unavailable")
        assert GROQ_KEY not in str(error.value) and CONVERSATION not in str(error.value)


@pytest.mark.parametrize("missing", [None, ""])
def test_a_provider_without_a_key_is_left_out(missing):
    first, calls = gemini(GOOD, key=missing)
    second, _ = groq('{"value": 8}')
    assert ask(FailoverClient([first, second], 300)).value == 8 and calls == []
    with pytest.raises(AiUnavailable) as error:
        ask(FailoverClient([first], 300))
    assert error.value.reason == "not_configured"


def test_the_longest_wait_is_the_time_allowed_for_each_provider(clock):
    def slow(seconds):
        def wait():
            clock.now += seconds
            return ReadTimeout()

        return wait

    # Gemini uses its 30 seconds at once. Groq has 20, then what is left.
    first, first_calls = gemini(slow(30), slow(30))
    second, second_calls = groq(slow(20), slow(9))
    started = clock.now
    with pytest.raises(AiUnavailable):
        ask(FailoverClient([first, second], 300))
    assert clock.now - started == 60
    assert len(first_calls) == 1 and [call["timeout"] for call in second_calls] == [20, 9]


def test_logs_name_the_provider_and_the_error_but_never_a_key_or_the_conversation(caplog):
    first, _ = gemini(ProviderError(503), CONVERSATION)
    second, _ = groq(ProviderError(429), GOOD)
    ai = FailoverClient([first, second], 300)
    with caplog.at_level(logging.DEBUG):
        for _ in range(2):
            with pytest.raises((AiUnavailable, IndexError)):
                ask(ai)
    for expected in ("gemini (gemini-test) attempt 1: outage", "invalid_answer", "groq (openai/gpt-oss-120b)", "quota"):
        assert expected in caplog.text
    for secret in (GEMINI_KEY, GROQ_KEY, CONVERSATION, "rules"):
        assert secret not in caplog.text


# Settings


def from_settings(**values):
    return Settings(_env_file=None, **values)


def test_settings(monkeypatch):
    for name in ("Groq", "Groq2", "Groq3", "GeminiApiKEy", "AI_PROVIDERS"):
        monkeypatch.delenv(name, raising=False)
    assert from_settings().provider_order == ["groq", "gemini-lite", "groq-second", "gemini"] and not from_settings().ai_configured
    assert from_settings(ai_providers=" Groq, gemini,groq ").provider_order == ["groq", "gemini"]
    monkeypatch.setenv("Groq", GROQ_KEY)
    only_groq = from_settings()
    assert only_groq.groq_api_key.get_secret_value() == GROQ_KEY and only_groq.ai_configured
    assert GROQ_KEY not in repr(only_groq)
    assert not from_settings(ai_providers="gemini").ai_configured
    for wrong in ("", "openai", "gemini,openai"):
        with pytest.raises(ValidationError):
            from_settings(ai_providers=wrong)


def test_the_routes_get_the_providers_of_the_settings(monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", SecretStr(GEMINI_KEY))
    monkeypatch.setattr(settings, "groq_api_key", SecretStr(GROQ_KEY))
    monkeypatch.setattr(settings, "ai_providers", "groq,gemini")
    get_ai.cache_clear()
    try:
        assert [(p.name, p.model) for p in get_ai().providers] == [
            ("groq", settings.groq_model), ("gemini", settings.gemini_model),
        ]
    finally:
        get_ai.cache_clear()


def test_the_routes_get_every_groq_key(monkeypatch):
    for number, setting in enumerate(("groq_api_key", "groq_api_key_2", "groq_api_key_3"), 1):
        monkeypatch.setattr(settings, setting, SecretStr(f"key-{number}"))
    monkeypatch.setattr(settings, "gemini_api_key", SecretStr(GEMINI_KEY))
    monkeypatch.setattr(settings, "ai_providers", "groq,gemini,groq-second")
    get_ai.cache_clear()
    try:
        assert [(p.name, p.account, p.api_key) for p in get_ai().providers] == [
            ("groq", "groq", "key-1"), ("groq", "groq2", "key-2"), ("groq", "groq3", "key-3"),
            ("gemini", "", GEMINI_KEY),
            ("groq-second", "groq", "key-1"), ("groq-second", "groq2", "key-2"), ("groq-second", "groq3", "key-3"),
        ]
    finally:
        get_ai.cache_clear()


# The real Groq library, with a server on this computer


@pytest.fixture
def local_groq(monkeypatch):
    received = []
    answers = []

    class Handler(BaseHTTPRequestHandler):
        def do_POST(self):
            received.append(json.loads(self.rfile.read(int(self.headers["Content-Length"]))))
            status, headers, body = answers.pop(0)
            content = json.dumps(body).encode()
            self.send_response(status)
            for name, value in {"Content-Type": "application/json", "Content-Length": len(content), **headers}.items():
                self.send_header(name, str(value))
            self.end_headers()
            self.wfile.write(content)

        def log_message(self, *_):
            pass

    server = HTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    monkeypatch.setenv("GROQ_BASE_URL", f"http://127.0.0.1:{server.server_port}")
    yield received, answers
    server.shutdown()
    server.server_close()


def completion(text):
    message = {"role": "assistant", "content": text}
    return 200, {}, {
        "id": "1", "object": "chat.completion", "created": 1, "model": "m",
        "choices": [{"index": 0, "message": message, "finish_reason": "stop"}],
    }


def test_the_real_groq_library(local_groq, caplog):
    received, answers = local_groq
    answers += [
        completion(GOOD),
        (429, {"retry-after": "7"}, {"error": {"message": f"{CONVERSATION}", "code": "rate_limit_exceeded"}}),
        (400, {}, {"error": {"message": f"{CONVERSATION}", "code": "json_validate_failed"}}),
        completion(GOOD),
    ]
    ai = GroqClient(GROQ_KEY, "qwen/qwen3.8-27b", 5, 2, 30)
    with caplog.at_level(logging.DEBUG):
        assert ask(ai).value == 3
        with pytest.raises(AiUnavailable) as error:
            ask(ai)
        assert (error.value.reason, error.value.retry_after) == ("quota", 7)
        assert len(received) == 2, "the library must not try again by itself"
        assert ask(ai).value == 3 and len(received) == 4
    assert received[0]["response_format"]["json_schema"]["strict"] is True
    assert CONVERSATION not in caplog.text and GROQ_KEY not in caplog.text


# In a visit


def test_a_visit_continues_with_groq_when_gemini_has_no_quota_left(client, people):
    from tests.test_audits import Visit

    turn = json.dumps(chat_turn(("wheelchair_ramps", "la rampe est large", "met", "Rampe à l'entrée.")))
    first, _ = gemini(ProviderError(429))
    second, _ = groq(turn)
    app.dependency_overrides[get_ai] = lambda: ai
    ai = FailoverClient([first, second], 300)
    try:
        visit = Visit(client, people)
        visit.started()
        answer = visit.say("La rampe est large")
        assert answer.status_code == 200
        assert [e["criterion"] for e in answer.json()["recorded_evidence"]] == ["wheelchair_ramps"]
    finally:
        app.dependency_overrides.clear()


def test_the_relay_replaces_the_keys():
    own = from_settings(GeminiApiKEy="own-gemini", Groq="own-groq")
    assert own.ai_key("groq") == "own-groq" and own.ai_address("groq") is None
    relay = from_settings(Groq="own-groq", ai_relay_url="https://relay.example/", ai_relay_key="access")
    assert relay.ai_key("gemini") == relay.ai_key("groq") == "access" and relay.ai_configured
    assert relay.ai_address("gemini") == "https://relay.example/ai/gemini"
    assert relay.ai_address("groq2") == "https://relay.example/ai/groq2" and relay.ai_key("groq2") == "access"
    assert relay.ai_address("dauph5") == "https://relay.example/ai/dauph5"
    assert from_settings(GeminiApiKEy="one", dauph6="three").gemini_accounts == ["gemini", "dauph6"]
    assert from_settings(Groq2="spare").groq_accounts == ["groq2"] and from_settings(Groq2="spare").ai_configured


def test_the_other_address_of_the_relay_is_tried_when_one_cuts_the_connection(monkeypatch):
    tried = []

    def connect(self, request):
        tried.append((request.url.host, request.headers["host"], request.extensions.get("sni_hostname")))
        if request.url.host != "192.0.2.2":
            raise httpx.ConnectError("cut")
        return httpx.Response(200)

    monkeypatch.setattr(httpx.HTTPTransport, "handle_request", connect)
    monkeypatch.setattr("socket.getaddrinfo", lambda *a, **k: [(0, 0, 0, "", (ip, 443)) for ip in ("192.0.2.1", "192.0.2.2")])
    http = httpx.Client(transport=EveryAddress())
    assert http.post("https://relay.example/ai/groq").status_code == 200
    name = "relay.example"  # Still the name that the certificate is checked against.
    assert tried == [(name, name, None), ("192.0.2.1", name, name), ("192.0.2.2", name, name)]
    http.post("https://relay.example/ai/groq")
    assert tried[3:] == [("192.0.2.2", name, name)]  # The address that works is used at once.


def test_no_address_of_the_relay_works(monkeypatch):
    def cut(self, request):
        raise httpx.ConnectError("cut")

    monkeypatch.setattr(httpx.HTTPTransport, "handle_request", cut)
    monkeypatch.setattr("socket.getaddrinfo", lambda *a, **k: [(0, 0, 0, "", ("192.0.2.1", 443))])
    with pytest.raises(httpx.ConnectError):
        httpx.Client(transport=EveryAddress()).get("https://relay.example/")
