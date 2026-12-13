import json
import re
import uuid
from datetime import UTC, datetime

import pytest
from fastapi.routing import iter_route_contexts
from fastapi.testclient import TestClient
from pydantic import TypeAdapter, ValidationError
from sqlalchemy import create_engine

from app import examples, health
from app.ai.schemas import MapAction
from app.enums import BusinessRequestStatus, CriterionCode, NeedCode, RequestStatus, RequestType, ResultCode
from app.establishments.models import Establishment
from app.export_openapi import OPENAPI_FILE
from app.main import app
from app.ontology.content import CRITERIA, NEEDS, RESULTS
from app.requests.models import Request
from app.requests.schemas import BusinessRequest

CONTRACT = app.openapi()
OPERATIONS = [
    pytest.param(path, method, operation, id=operation["operationId"])
    for path, methods in CONTRACT["paths"].items()
    for method, operation in methods.items()
]


def resolve(reference: str) -> dict:
    return CONTRACT["components"]["schemas"][reference.rsplit("/", 1)[1]]


def names_in(schema, seen=None) -> set[str]:
    """Every property name and possible text value in a schema, with the schemas it refers to."""
    seen = set() if seen is None else seen
    found = set()
    if isinstance(schema, list):
        for item in schema:
            found |= names_in(item, seen)
    elif isinstance(schema, dict):
        if "$ref" in schema and schema["$ref"] not in seen:
            seen.add(schema["$ref"])
            found |= names_in(resolve(schema["$ref"]), seen)
        found |= set(schema.get("properties", {}))
        found |= {value for value in (*schema.get("enum", []), schema.get("const")) if isinstance(value, str)}
        for key, value in schema.items():
            if key not in ("$ref", "enum", "const", "examples", "example"):
                found |= names_in(value, seen)
    return found


def success_content(operation: dict) -> dict:
    status = next(status for status in operation["responses"] if status.startswith("2"))
    return operation["responses"][status].get("content", {})


# Health


def test_health_checks_the_database(client, database):
    answer = client.get("/api/health")
    assert answer.status_code == 200
    assert answer.json() == {"status": "ok", "database": "ok", "ai_configured": False}


def test_health_reports_a_missing_database(client, monkeypatch):
    nowhere = create_engine(
        "postgresql+psycopg://nobody:secret@127.0.0.1:1/none", connect_args={"connect_timeout": 1}
    )
    monkeypatch.setattr(health, "engine", nowhere)
    answer = client.get("/api/health")
    assert answer.status_code == 503
    assert answer.json() == {"status": "error", "database": "unavailable", "ai_configured": False}


# Ontology


def test_ontology_route_returns_the_loaded_content(client, database):
    assert client.get("/api/ontology").json() == examples.ONTOLOGY


def test_codes_in_the_api_match_the_ontology():
    assert list(NeedCode) == list(NEEDS)
    assert list(CriterionCode) == list(CRITERIA)
    assert list(ResultCode) == list(RESULTS)


# Contract


def test_exported_contract_is_up_to_date():
    exported = json.loads(OPENAPI_FILE.read_text(encoding="utf-8"))
    assert exported == CONTRACT, "Run: python -m app.export_openapi"


@pytest.mark.parametrize("path, method, operation", OPERATIONS)
def test_examples_match_the_models(path, method, operation):
    content = success_content(operation)
    if "application/json" not in content:
        assert operation["operationId"] in {"speak", "report_review", "get_review_image", "get_admin_review_image"}
        return
    route = next(r for r in iter_route_contexts(app.routes) if r.name == operation["operationId"])
    TypeAdapter(route.response_model).validate_python(content["application/json"]["example"], extra="forbid")


ANY_ID = examples.CAFE_ID


def sample_input(operation: dict) -> dict:
    """The documented example of the request body, if there is one."""
    body = operation.get("requestBody", {}).get("content", {})
    if "application/json" in body:
        return {"json": resolve(body["application/json"]["schema"]["$ref"])["examples"][0]}
    if operation["operationId"] == "transcribe":
        return {"files": {"audio": ("question.webm", b"audio")}}
    if operation["operationId"] == "post_review":
        return {"data": {"stars": 5, "comment": "Bien"}}
    return {}


BUILT = {
    "get_chat_insights", "list_chat_records", "get_health", "get_ontology", "sign_up", "log_in", "get_current_account", "list_accounts", "get_account",
    "send_opening_request", "send_update_request", "list_own_requests", "get_own_request", "list_requests",
    "get_request", "change_request_status", "search_establishments", "get_establishment",
    "list_own_establishments", "get_own_establishment", "start_audit", "get_audit", "list_audit_messages",
    "send_audit_message", "save_evidence", "suggest_scores", "confirm_scores", "get_report",
    "list_reviews", "post_review", "report_review", "get_review_image", "list_own_reviews", "list_admin_reviews",
    "list_alerts", "analyse_reviews", "change_alert", "request_visit",
    "moderate_review", "get_admin_review_image", "ask_assistant", "transcribe", "speak", "list_promo_codes", "create_promo_code",
    "create_association_account", "renew_association_password", "list_own_visits", "start_own_visit",
    "get_audit_as_association", "list_audit_messages_as_association", "send_audit_message_as_association",
    "save_evidence_as_association", "suggest_scores_as_association",
}


def required_role(path: str, method: str) -> str | None:
    if path.startswith("/api/admin"):
        return "admin"
    if path.startswith("/api/association"):
        return "association"
    if path.startswith("/api/business"):
        return "business"
    if path.endswith(("/reviews", "/reports")) and method == "post":
        return "user"
    return "any" if path == "/api/auth/me" else None


def request_to(client, path, method, operation, headers=None):
    url = re.sub(r"\{.*?\}", ANY_ID, path.replace("{criterion}", "ambiance"))
    return client.request(method, url, headers=headers, **sample_input(operation))


@pytest.mark.parametrize("path, method, operation", OPERATIONS)
def test_unfinished_routes_answer_501(client, people, path, method, operation):
    if operation["operationId"] in BUILT:
        assert "501" not in operation["responses"]
        return
    role = required_role(path, method)
    answer = request_to(client, path, method, operation, people[role][0] if role else None)
    assert answer.status_code == 501, answer.text
    assert answer.json()["code"] == "not_built"
    assert "501" in operation["responses"]


@pytest.mark.parametrize("path, method, operation", OPERATIONS)
def test_every_protected_route_checks_the_role(client, people, path, method, operation):
    """Also the routes that still answer 501: nobody reaches them with the wrong role."""
    role = required_role(path, method)
    if role is None:
        return
    assert request_to(client, path, method, operation).status_code == 401
    forged = {"Authorization": "Bearer not-a-token"}
    assert request_to(client, path, method, operation, forged).status_code == 401
    if role == "any":
        return
    for other in ("user", "business", "association", "admin"):
        if other != role:
            answer = request_to(client, path, method, operation, people[other][0])
            assert answer.status_code == 403, (other, answer.text)
            assert answer.json()["code"] == "forbidden"


def test_invalid_input_uses_the_common_error_format(client):
    answer = client.post("/api/auth/login", json={"email": "wrong", "password": "my-secret"})
    assert answer.status_code == 422
    assert answer.json()["code"] == "invalid_input"
    assert answer.json()["fields"][0]["field"] == "email"
    assert "my-secret" not in answer.text


@pytest.mark.parametrize(
    "method, url, data",
    [
        ("POST", "/api/auth/signup", {"email": "a@example.com", "password": "12345678", "display_name": "A", "role": "admin"}),
        ("POST", f"/api/admin/requests/{ANY_ID}/status", {"status": "rejected"}),
        ("POST", f"/api/admin/requests/{ANY_ID}/status", {"status": "published"}),
        ("GET", "/api/establishments?west=10", None),
    ],
    ids=["admin sign-up", "rejection without reason", "publishing without audit", "incomplete area"],
)
def test_refused_input(client, people, method, url, data):
    assert client.request(method, url, json=data, headers=people["admin"][0]).status_code == 422


def test_examples_keep_empty_fields():
    """FastAPI removes them by default, which would give the interfaces incomplete fake data."""
    request = success_content(CONTRACT["paths"]["/api/business/requests/{request_id}"]["get"])
    assert request["application/json"]["example"] == examples.BUSINESS_REQUEST
    assert None in examples.BUSINESS_REQUEST.values()


def test_the_five_map_actions():
    actions = TypeAdapter(list[MapAction]).validate_python(examples.ASSISTANT_REPLY["actions"])
    assert {a.type for a in actions} == {"show_places", "focus_place", "move_map", "set_filters", "clear"}
    with pytest.raises(ValidationError):
        TypeAdapter(MapAction).validate_python({"type": "delete_place"})


# Auditor anonymity

SECRET_NAME = re.compile(
    r"audit|visit|chatbot|planned|started|finished|in_progress|confirmed|source_message|suggested|updated_at"
)


@pytest.mark.parametrize(
    "path, method, operation", [p for p in OPERATIONS if not p.values[0].startswith(("/api/admin", "/api/association"))]
)
def test_business_and_public_answers_reveal_nothing_about_the_audit(path, method, operation):
    for response in operation["responses"].values():
        for content in response.get("content", {}).values():
            leaks = {name for name in names_in(content.get("schema", {})) if SECRET_NAME.search(name)}
            assert not leaks
            example = json.dumps(content.get("example", {}), ensure_ascii=False)
            secrets = (
                examples.ADMIN_ID,
                examples.AUDIT_ID,
                examples.AUDIT["auditor"]["display_name"],
                examples.AUDITOR_MESSAGE["text"],
                examples.CHATBOT_MESSAGE["text"],
                examples.AUDIT["started_at"][:10],
            )
            assert not [secret for secret in secrets if secret in example]


def test_the_anonymity_check_detects_admin_data():
    audit = success_content(CONTRACT["paths"]["/api/admin/audits/{audit_id}"]["get"])
    found = {name for name in names_in(audit["application/json"]["schema"]) if SECRET_NAME.search(name)}
    assert {"auditor", "started_at", "finished_at", "source_message_id"} <= found


def test_business_dates_have_no_time():
    for model in ("BusinessRequest", "BusinessReport"):
        assert '"date-time"' not in json.dumps(CONTRACT["components"]["schemas"][model])


def test_a_business_gets_no_sign_of_a_visit():
    """D-30: the whole answer is identical before, during and after the visit, until publication."""
    place = Establishment(id=uuid.uuid4(), name="Test", category="cafe", city="Tunis")
    request = Request(
        id=uuid.uuid4(), type=RequestType.OPENING, message="Bonjour", created_at=datetime(2026, 12, 1, tzinfo=UTC)
    )
    answers = []
    for day, status in enumerate(
        (RequestStatus.PENDING, RequestStatus.VISIT_PLANNED, RequestStatus.VISITED), start=1
    ):
        request.status = status
        request.updated_at = datetime(2026, 12, day, tzinfo=UTC)
        answers.append(BusinessRequest.build(request, place).model_dump_json())
    assert answers[0] == answers[1] == answers[2]
    assert json.loads(answers[0])["status"] == "pending"


def test_a_business_sees_only_three_statuses():
    assert set(BusinessRequestStatus) == {"pending", "published", "rejected"}


# The AI is optional


def test_the_rest_works_when_the_ai_breaks(database, monkeypatch):
    def broken(*_args, **_kwargs):
        raise RuntimeError("AI is down")

    monkeypatch.setattr("app.ai.routes.assistant.answer", broken)
    client = TestClient(app, raise_server_exceptions=False)
    assert client.post("/api/assistant/messages", json={"text": "Bonjour"}).status_code == 500
    assert client.get("/api/health").status_code == 200
    assert client.get("/api/ontology").status_code == 200
