"""The sample places: loading, loading again, removing, the refusal outside local, and what the map shows."""

import json
import uuid
from dataclasses import replace

import pytest
from sqlalchemy import func, select

from app.accounts.models import Account
from app.ai.cities import covered
from app.audits.models import Audit, Evidence, Score
from app.config import settings
from app.enums import CriterionCode
from app.establishments.models import Establishment
from app.ontology.content import CRITERIA
from app.requests.models import Request
from app.reviews.models import Review
from app.sample.load import (
    CITY_CENTRES,
    DATA_FILE,
    MAX_DISTANCE_KM,
    NEEDS,
    SAMPLE_DOMAIN,
    TUNISIA_BOX,
    SampleDataError,
    haversine_km,
    load_sample,
    read_sample_data,
    remove_sample,
)

PASSWORD = "a-test-password-1"
PLACES, PUBLISHED, REVIEWS = 43, 39, 46
# 41 businesses (one has three places), 2 association members, 4 users and 1 admin.
ACCOUNTS = 48


def count(session, model):
    return session.scalar(select(func.count()).select_from(model))


def snapshot(session):
    accounts = sorted((str(a.id), a.email, a.password_hash) for a in session.scalars(select(Account)))
    places = sorted(
        (str(e.id), e.name, e.visible_on_map, str(e.owner_id)) for e in session.scalars(select(Establishment))
    )
    return accounts, places, *(count(session, model) for model in (Evidence, Score, Request, Audit, Review))


def published_names():
    return {place.name for place in read_sample_data().places if place.status == "published"}


def write_data(tmp_path, change):
    """A copy of places.json, changed by `change(raw)`, read back the way the loader reads it."""
    raw = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    change(raw)
    path = tmp_path / "places.json"
    path.write_text(json.dumps(raw), encoding="utf-8")
    return path


def test_load_into_an_empty_database(client, session):
    counts = load_sample(session)

    assert counts == {"places": PLACES, "published": PUBLISHED, "accounts": ACCOUNTS}
    places = session.scalars(select(Establishment)).all()
    assert len(places) == PLACES
    assert all(place.is_sample for place in places)
    assert sum(place.visible_on_map for place in places) == PUBLISHED
    statuses = sorted(request.status for request in session.scalars(select(Request)))
    assert statuses.count("published") == PUBLISHED
    assert statuses.count("visit_planned") == 1
    assert statuses.count("visited") == 1
    assert statuses.count("pending") == 2  # a new place, and a published one that asks for a new visit
    assert statuses.count("rejected") == 1
    assert count(session, Audit) == PUBLISHED + 2  # one planned, and one waiting for the admin
    assert count(session, Evidence) == 10 * (PUBLISHED + 1)
    assert count(session, Score) == 4 * (PUBLISHED + 1)
    assert count(session, Review) == REVIEWS


def test_loading_twice_changes_nothing(client, session):
    load_sample(session)
    first = snapshot(session)

    load_sample(session)

    assert snapshot(session) == first


def test_only_missing_adds_new_places_and_leaves_the_others(client, session):
    data = read_sample_data()
    old = replace(data, places=data.places[:3])
    load_sample(session, old)
    changed = session.scalar(select(Establishment).where(Establishment.name == "Café Exemple Jasmin"))
    changed.description = "Changed during a demo"
    session.commit()

    load_sample(session, only_missing=True)

    assert count(session, Establishment) == PLACES
    session.refresh(changed)
    assert changed.description == "Changed during a demo"


@pytest.mark.parametrize("area", ["La Marsa", "Gammarth", "Sidi Bou Said", "Banlieue sud"])
def test_each_area_has_several_cafes_for_a_wheelchair_user_and_a_calm_one(area):
    cafes = [p for p in read_sample_data().places if p.category == "cafe" and p.city in covered(area) and p.scores]
    assert len(cafes) >= 3
    assert sum(p.scores["mobility"]["value"] >= 5 for p in cafes) >= 2
    assert any(p.criteria["ambiance"]["result"] == "met" for p in cafes), "a calm one"


def test_only_published_places_appear_on_the_map(client, session):
    load_sample(session)

    answer = client.get("/api/establishments")

    assert answer.status_code == 200
    places = answer.json()
    assert {place["name"] for place in places} == published_names()
    assert len(places) == PUBLISHED
    assert all(place["is_sample"] is True for place in places)
    for hidden in ("Café Exemple Myrte", "Boutique Exemple Lilas", "Restaurant Exemple Grenade", "Café Exemple Grenadine"):
        assert hidden not in answer.text


def test_published_places_have_ten_criteria_and_four_scores(client, session):
    load_sample(session)

    places = session.scalars(select(Establishment).where(Establishment.visible_on_map.is_(True))).all()
    assert len(places) == PUBLISHED
    expected_criteria = {code.value for code in CriterionCode}
    for place in places:
        audit = session.scalar(
            select(Audit).join(Request, Request.id == Audit.request_id).where(Request.establishment_id == place.id)
        )
        assert audit is not None and audit.status == "confirmed", place.name
        evidence = session.scalars(select(Evidence).where(Evidence.audit_id == audit.id)).all()
        assert {row.criterion_code for row in evidence} == expected_criteria, place.name
        scores = session.scalars(select(Score).where(Score.audit_id == audit.id)).all()
        assert {row.need_code for row in scores} == {None, *NEEDS}, place.name
        assert all(row.confirmed_value is not None for row in scores), place.name


def test_every_place_is_clearly_sample_data(client, session):
    load_sample(session)

    for place in session.scalars(select(Establishment)):
        assert place.is_sample is True
        assert "Exemple" in place.name
        assert place.phone is None
    emails = [account.email for account in session.scalars(select(Account))]
    assert emails and all(email.endswith(SAMPLE_DOMAIN) for email in emails)


def test_scores_agree_with_the_recorded_criteria():
    """Hand-written examples, not a formula (D-31). These are the rules they must respect (guidance.py levels)."""
    for place in read_sample_data().places:
        if place.status != "published":
            continue
        scores = {area: item["value"] for area, item in place.scores.items()}
        for need in NEEDS:
            results = [
                item["result"]
                for code, item in place.criteria.items()
                if need in CRITERIA[code]["needs"]
            ]
            if scores[need] >= 7:
                assert "not_met" not in results, f"{place.name}: {need} is high but a criterion is not met"
            if scores[need] <= 3:
                assert "not_met" in results, f"{place.name}: {need} is low but no criterion is not met"
        if min(scores[need] for need in NEEDS) <= 3:
            assert scores["overall"] <= 6, f"{place.name}: a serious barrier keeps the overall score at 6 or less"


def test_some_places_are_good_for_one_need_and_poor_for_another():
    places = [place for place in read_sample_data().places if place.status == "published"]
    mixed = [
        place
        for place in places
        if max(place.scores[need]["value"] for need in NEEDS) >= 7
        and min(place.scores[need]["value"] for need in NEEDS) <= 3
    ]
    assert len(mixed) >= 2


def test_the_sample_has_good_average_and_poor_results_and_not_applicable():
    places = [place for place in read_sample_data().places if place.status == "published"]
    overall = [place.scores["overall"]["value"] for place in places]
    assert any(value >= 7 for value in overall)
    assert any(4 < value < 7 for value in overall)
    assert any(value <= 3 for value in overall)
    results = {item["result"] for place in places for item in place.criteria.values()}
    assert "not_applicable" in results


def test_positions_are_in_tunisia_and_near_their_city():
    west, south, east, north = TUNISIA_BOX
    for place in read_sample_data().places:
        assert west <= place.longitude <= east and south <= place.latitude <= north, place.name
        centre_lon, centre_lat = CITY_CENTRES[place.city]
        distance = haversine_km(place.longitude, place.latitude, centre_lon, centre_lat)
        assert distance <= MAX_DISTANCE_KM, place.name


def test_the_file_is_checked_before_anything_is_written(tmp_path):
    def missing_criterion(raw):
        del raw["places"][0]["criteria"]["braille_menu"]

    def not_fictional(raw):
        raw["places"][0]["name"] = "Café Jasmin"

    def outside_tunisia(raw):
        raw["places"][0]["longitude"] = 2.35
        raw["places"][0]["latitude"] = 48.85

    def far_from_city(raw):
        raw["places"][0]["latitude"] = 36.30

    def with_phone(raw):
        raw["places"][0]["phone"] = "+216 00 000 000"

    for change in (missing_criterion, not_fictional, outside_tunisia, far_from_city, with_phone):
        with pytest.raises(SampleDataError):
            read_sample_data(write_data(tmp_path, change))


def test_removing_keeps_other_data(client, session, people):
    real_owner = uuid.UUID(people["business"][1]["id"])
    real = Establishment(
        owner_id=real_owner,
        name="Vrai café",
        category="cafe",
        address="Adresse réelle",
        city="Tunis",
        position="SRID=4326;POINT(10.18 36.80)",
        visible_on_map=True,
        is_sample=False,
    )
    session.add(real)
    session.commit()
    load_sample(session)

    counts = remove_sample(session)

    assert counts == {"places": PLACES, "accounts": ACCOUNTS}
    remaining = session.scalars(select(Establishment)).all()
    assert [place.name for place in remaining] == ["Vrai café"]
    assert session.get(Account, real_owner) is not None
    assert count(session, Request) == 0 and count(session, Audit) == 0
    assert all(not account.email.endswith(SAMPLE_DOMAIN) for account in session.scalars(select(Account)))


def test_removing_refuses_when_a_real_review_is_on_a_sample_place(client, session, people):
    load_sample(session)
    place = session.scalar(select(Establishment).where(Establishment.is_sample.is_(True)).limit(1))
    session.add(Review(establishment_id=place.id, account_id=uuid.UUID(people["user"][1]["id"]), stars=4))
    session.commit()

    with pytest.raises(SampleDataError):
        remove_sample(session)

    assert count(session, Establishment) == PLACES
    assert count(session, Review) == REVIEWS + 1


def test_refused_outside_local(client, session, monkeypatch):
    monkeypatch.setattr(settings, "environment", "production")

    with pytest.raises(SampleDataError):
        load_sample(session)
    with pytest.raises(SampleDataError):
        remove_sample(session)
    assert count(session, Establishment) == 0

    load_sample(session, allow_non_local=True)
    assert count(session, Establishment) == PLACES


def test_password_option_lets_a_developer_log_in(client, session):
    load_sample(session, password=PASSWORD)

    admin = client.post("/api/auth/login", json={"email": "admin@sample.example", "password": PASSWORD})
    business = client.post(
        "/api/auth/login", json={"email": "owner-cafe-jasmin@sample.example", "password": PASSWORD}
    )

    assert admin.status_code == 200 and admin.json()["account"]["role"] == "admin"
    assert business.status_code == 200 and business.json()["account"]["role"] == "business"


def test_without_the_option_nobody_knows_the_password(client, session):
    load_sample(session)

    answer = client.post("/api/auth/login", json={"email": "admin@sample.example", "password": PASSWORD})

    assert answer.status_code == 401


# The three stories of the demo: the assistant has a good answer, and a place that is popular but has a serious barrier.


@pytest.mark.parametrize(
    ("need", "good", "popular"),
    [
        ("mobility", "restaurant-basilic", "restaurant-olivier"),
        ("hearing", "culture-mosaique", "museum-populaires"),
    ],
)
def test_each_story_has_a_good_answer_and_a_popular_place_with_a_barrier(need, good, popular):
    places = {place.key: place for place in read_sample_data().places}
    good, popular = places[good], places[popular]
    assert good.scores[need]["value"] >= 9 and popular.scores[need]["value"] <= 3
    assert good.city == popular.city or need == "hearing"
    assert max(review["stars"] for review in popular.reviews) == 5


def test_no_visit_detail_is_written_in_a_note():
    """The report must not say who visited, or when."""
    for place in read_sample_data().places:
        for item in (*place.criteria.values(), *place.scores.values()):
            text = (item.get("note") or item["reason"]).lower()
            assert not any(word in text for word in ("visite du", "auditeur", "association", "hier", "202")), text


def test_dates_are_in_the_past_and_in_order(client, session):
    load_sample(session)
    for review, published in session.execute(
        select(Review, Request.published_at)
        .join(Request, Request.establishment_id == Review.establishment_id)
        .where(Request.published_at.is_not(None))
    ):
        assert published < review.created_at
    for created, published in session.execute(select(Request.created_at, Request.published_at)):
        assert published is None or created < published


@pytest.mark.parametrize(
    ("email", "role"), [("association", "association"), ("karim", "user"), ("owner-cafe-jasmin", "business")]
)
def test_there_is_an_account_for_each_interface(client, session, email, role):
    load_sample(session, password=PASSWORD)
    answer = client.post("/api/auth/login", json={"email": f"{email}@sample.example", "password": PASSWORD})
    assert answer.json()["account"]["role"] == role
    headers = {"Authorization": f"Bearer {answer.json()['access_token']}"}
    if role == "association":
        visits = client.get("/api/association/audits", headers=headers).json()
        assert {"planned", "awaiting_confirmation"} <= {visit["status"] for visit in visits}
    if role == "business":
        places = client.get("/api/business/establishments", headers=headers).json()
        assert len(places) == 3


def test_a_review_that_the_app_would_refuse_is_refused(tmp_path):
    def insult(raw):
        next(place for place in raw["places"] if place.get("reviews"))["reviews"][0]["comment"] = "Quel connard"

    def unknown_author(raw):
        next(place for place in raw["places"] if place.get("reviews"))["reviews"][0]["author"] = "nobody"

    for change in (insult, unknown_author):
        with pytest.raises(SampleDataError):
            read_sample_data(write_data(tmp_path, change))


def test_easy_logins_can_be_set_again_after_the_data_is_loaded_again(client, session):
    from app.sample.load import set_easy_logins

    for _ in range(2):
        load_sample(session)
        set_easy_logins(session)
        for word, role in (("user", "user"), ("business", "business"), ("association", "association"), ("admin", "admin")):
            answer = client.post("/api/auth/login", json={"email": f"{word}@sample.example", "password": word})
            assert answer.status_code == 200 and answer.json()["account"]["role"] == role


def test_someone_who_wants_a_calm_cafe_has_one_and_a_popular_one_is_noisy():
    places = {place.key: place for place in read_sample_data().places}
    assert places["cafe-amande"].criteria["ambiance"]["result"] == "met"
    assert places["cafe-jasmin"].criteria["ambiance"]["result"] == "not_met"
