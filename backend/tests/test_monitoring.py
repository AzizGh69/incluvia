"""Monitoring of the reviews: what raises an alert, what does not, and what an admin can do with it."""

import uuid
from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import update

from app.database import SessionLocal
from app.enums import AlertKind, AlertPriority, IssueCode
from app.monitoring import service
from app.monitoring.detection import ReviewData, drop_probability, find_signals
from app.reviews.models import Review
from tests.helpers import sign_up
from tests.test_map import place
from tests.test_reviews import post, url

NOW = datetime(2026, 12, 13, tzinfo=UTC)
ALERTS = "/api/admin/alerts"


def review(stars, days_ago, comment=None, author=None):
    return ReviewData(uuid.uuid4(), author or uuid.uuid4(), stars, comment, NOW - timedelta(days=days_ago))


def found(*reviews, **more):
    return {(s.kind, s.issue): s for s in find_signals(reviews, NOW, **more)}


# Detection


def test_the_chance_of_a_drop_is_exact():
    assert drop_probability([1, 1], [5, 5]) == pytest.approx(1 / 6)
    assert drop_probability([5, 5], [5, 5, 5]) == 1
    # Many reviews: the approximation agrees that this is not chance, and that the same stars are nothing special.
    assert drop_probability([1, 2] * 20, [4, 5] * 40) < 0.001
    assert drop_probability([4, 5] * 20, [4, 5] * 40) == pytest.approx(0.5, abs=0.02)


def test_a_rating_drop_needs_enough_people_and_more_than_chance():
    before = [review(stars, 100 + i) for i, stars in enumerate((5, 4, 5, 5))]
    signal = found(*before, *(review(stars, i) for i, stars in enumerate((2, 1, 2))))[AlertKind.RATING_DROP, None]
    assert signal.priority == AlertPriority.HIGH
    assert signal.facts["recent_average"] == 1.7 and signal.facts["previous_average"] == 4.8
    assert signal.facts["chance"] == pytest.approx(1 / 35, abs=0.001)
    assert len(signal.reviews) == 3
    assert not found(*before, review(1, 1), review(1, 2))  # Two reviews are not a trend.
    assert not found(*before, review(4, 1), review(4, 2), review(5, 3))
    angry = uuid.uuid4()
    assert not found(*before, *(review(1, i, author=angry) for i in range(5)))  # One person counts once.


def test_a_problem_needs_two_people_and_an_incident_only_one():
    one = uuid.uuid4()
    closed = "Les toilettes étaient fermées."
    assert not found(review(2, 3, closed, one), review(2, 1, closed, one))
    signal = found(review(2, 3, closed, one), review(3, 1, "The toilet was locked"))[AlertKind.RECURRING_ISSUE, IssueCode.TOILETS]
    assert signal.priority == AlertPriority.MEDIUM and signal.facts["people"] == 2
    incident = found(review(1, 1, "Je suis tombée sur la rampe"))[AlertKind.INCIDENT, IssueCode.INJURY]
    assert incident.priority == AlertPriority.CRITICAL
    assert not found(review(1, 200, "Je suis tombée sur la rampe"))


def test_denying_what_the_visit_recorded_is_more_urgent():
    reviews = review(2, 3, "Toilettes fermées"), review(3, 1, "The toilet was locked")
    signal = found(*reviews, results={"toilet_passage": "met"})[AlertKind.RECURRING_ISSUE, IssueCode.TOILETS]
    assert signal.priority == AlertPriority.HIGH and signal.facts["contradicts"] == ["toilet_passage"]
    assert found(*reviews, results={"toilet_passage": "not_met"})[AlertKind.RECURRING_ISSUE, IssueCode.TOILETS].facts["contradicts"] == []


def test_a_closed_alert_comes_back_only_with_new_reviews():
    closed = {(AlertKind.INCIDENT, IssueCode.INJURY): NOW - timedelta(days=5)}
    assert not found(review(1, 6, "I fell at the entrance"), closed=closed)
    assert found(review(1, 4, "I fell at the entrance"), closed=closed)


# Through the API


@pytest.fixture
def cafe(client, people):
    return place(client, people, "Café", 10.18, 36.80)


def alerts(client, people, **query):
    answer = client.get(ALERTS, params=query, headers=people["admin"][0])
    assert answer.status_code == 200, answer.text
    return answer.json()["items"]


def complain(client, people, cafe, comment="Les toilettes étaient fermées.", stars=2):
    people["visitor"] = sign_up(client, "user")
    assert post(client, people, cafe, stars, comment, who="visitor").status_code == 201


def test_new_reviews_raise_one_alert_that_grows(client, people, cafe):
    complain(client, people, cafe)
    assert alerts(client, people) == []
    complain(client, people, cafe, "Bon café. The toilet was locked")
    [alert] = alerts(client, people)
    assert (alert["kind"], alert["issue"], alert["status"], alert["facts"]["people"]) == ("recurring_issue", "toilets", "new", 2)
    assert alert["business"]["email"] and alert["establishment"]["id"] == cafe
    complain(client, people, cafe, "el twalet msakra")
    [grown] = alerts(client, people)
    assert grown["id"] == alert["id"] and grown["priority"] == "high"
    assert [r["excerpt"] for r in grown["reviews"]][:2] == ["el twalet msakra", "The toilet was locked"]


def test_the_most_urgent_first(client, people, cafe):
    complain(client, people, cafe)
    complain(client, people, cafe)
    complain(client, people, cafe, "They refused my guide dog", 1)
    assert [a["priority"] for a in alerts(client, people)][0] == "critical"


def test_only_for_admins(client, people, cafe):
    for who in ("user", "business", "association"):
        assert client.get(ALERTS, headers=people[who][0]).status_code == 403
        assert client.post(f"{ALERTS}/analyse", headers=people[who][0]).status_code == 403
    assert client.get(ALERTS).status_code == 401


def test_a_hidden_review_raises_nothing(client, people, cafe):
    complain(client, people, cafe, "Je suis tombée à cause du tapis", 1)
    [alert] = alerts(client, people)
    admin = people["admin"][0]
    client.post(f"/api/admin/reviews/{alert['reviews'][0]['id']}/status", json={"status": "hidden"}, headers=admin)
    assert client.post(f"{ALERTS}/{alert['id']}/status", json={"status": "dismissed", "note": " Faux avis "}, headers=admin).json()["note"] == "Faux avis"
    assert client.post(f"{ALERTS}/analyse", headers=admin).json() == {"places": 1, "new_alerts": 0}
    assert alerts(client, people) == []
    assert [a["status"] for a in alerts(client, people, show="closed")] == ["dismissed"]
    # Closed for good.
    assert client.post(f"{ALERTS}/{alert['id']}/status", json={"status": "new"}, headers=admin).status_code == 409


def test_a_visit_can_be_asked_for_and_the_business_sees_nothing(client, people, cafe):
    business, admin = people["business"][0], people["admin"][0]
    own = "/api/business/requests"
    seen = client.get(own, headers=business).json()
    complain(client, people, cafe, "Je suis tombée à l'entrée", 1)
    [alert] = alerts(client, people)
    assert client.post(f"{ALERTS}/{alert['id']}/status", json={"status": "visit_requested"}, headers=admin).status_code == 409
    asked = client.post(f"{ALERTS}/{alert['id']}/visit", headers=admin)
    assert asked.status_code == 200 and asked.json()["status"] == "visit_requested"
    request = asked.json()["request_id"]
    assert client.post(f"{ALERTS}/{alert['id']}/visit", headers=admin).status_code == 409
    planned = client.post(f"/api/admin/requests/{request}/status", json={"status": "visit_planned"}, headers=admin)
    assert planned.status_code == 200 and planned.json()["status"] == "visit_planned"
    # D-30: no sign of it, neither in the list, nor by its address, nor as a refusal of their own request.
    assert client.get(own, headers=business).json() == seen
    assert client.get(f"{own}/{request}", headers=business).status_code == 404
    update_url = f"/api/business/establishments/{cafe}/update-requests"
    assert client.post(update_url, json={"services_added": "Une rampe."}, headers=business).status_code == 201


def test_old_reviews_are_found_by_the_full_analysis(client, people, cafe):
    with SessionLocal() as session:
        session.add(Review(establishment_id=cafe, account_id=people["user"][1]["id"], stars=1, comment="I was stuck in the lift"))
        session.commit()
    assert client.post(f"{ALERTS}/analyse", headers=people["admin"][0]).json() == {"places": 1, "new_alerts": 1}
    assert alerts(client, people)[0]["issue"] == "trapped"
    with SessionLocal() as session:
        session.execute(update(Review).values(created_at=datetime.now(UTC) - timedelta(days=200)))
        session.commit()
    assert client.post(f"{ALERTS}/analyse", headers=people["admin"][0]).json()["new_alerts"] == 0


def test_a_failure_of_the_analysis_never_loses_a_review(client, people, cafe, monkeypatch):
    def broken(*_):
        raise RuntimeError

    monkeypatch.setattr(service, "find_signals", broken)
    assert post(client, people, cafe).status_code == 201
    assert client.get(url(cafe)).json()["total"] == 1
