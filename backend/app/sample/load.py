"""Loads fictional sample places into the database. Can be run again safely.

    python -m app.sample.load                    add or update the sample places
    python -m app.sample.load --set-password     same, and asks for a password for the sample accounts
    python -m app.sample.load --easy-logins      same, with the accounts user, business, association and admin
    python -m app.sample.load --if-missing       adds only the sample places that are not there yet
    python -m app.sample.load --remove           removes the sample places only
    python -m app.sample.load --allow-non-local  needed when ENVIRONMENT is not "local"

Only rows marked as sample data are ever changed or removed. Data is read from places.json.
"""

import argparse
import functools
import getpass
import json
import math
import secrets
import sys
import uuid
from dataclasses import dataclass, field
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from pathlib import Path
from typing import Any

from sqlalchemy import delete, exists, func, select
from sqlalchemy.orm import Session

from app.accounts.models import Account
from app.audits.models import Audit, Evidence, Score
from app.config import settings
from app.create_admin import MIN_PASSWORD_LENGTH
from app.database import SessionLocal
from app.enums import AccessAnswer, AuditStatus, CriterionCode, RequestStatus, RequestType, ResultCode, Role, VisitorNeed
from app.errors import ApiError
from app.establishments.models import Establishment
from app.moderation import ensure_comment_allowed
from app.monitoring.service import watch_every_place
from app.ontology.models import CriterionResult
from app.requests.models import Request
from app.reviews.models import Review, ReviewReport
from app.promo_codes.models import PromoCode
from app.security import hash_password

DATA_FILE = Path(__file__).with_name("places.json")

# Sample accounts are the ones with this email domain. Nothing else is ever changed or removed.
SAMPLE_DOMAIN = "@sample.example"
# Easy login, for a demo: the sample account that gets it. Its password is the same word.
EASY_LOGINS = {"user": "yasmine", "business": "owner-cafe-jasmin", "association": "association", "admin": "admin"}
CATEGORIES = (
    "cafe", "restaurant", "hotel", "shop", "museum", "pharmacy", "health", "culture", "administration", "other",
)
# Centre of each city, and the largest distance allowed from it for a sample place.
CITY_CENTRES = {
    "Tunis": (10.1815, 36.8065), "Ariana": (10.1647, 36.8625), "Ben Arous": (10.2189, 36.7533),
    "La Marsa": (10.3247, 36.8782), "Gammarth": (10.2890, 36.9130), "Sidi Bou Said": (10.3410, 36.8700),
    "Hammam Lif": (10.3385, 36.7270), "Ezzahra": (10.3050, 36.7430), "Radès": (10.2740, 36.7670),
    "Mégrine": (10.2340, 36.7690),
    "Sousse": (10.6369, 35.8256),
    "Sfax": (10.7603, 34.7406),
    "Hammamet": (10.6167, 36.4),
    "Nabeul": (10.7357, 36.4513),
    "Bizerte": (9.8739, 37.2744),
    "Kairouan": (10.0963, 35.6781),
    "Houmt Souk": (10.8575, 33.8758),
    "Tozeur": (8.1335, 33.9197),
    "Monastir": (10.8262, 35.7643),
    "Mahdia": (11.0622, 35.5047),
    "Tabarka": (8.758, 36.9544),
    "Gabès": (10.0982, 33.8815),
}
MAX_DISTANCE_KM = 6
# Longitude and latitude of Tunisia, roughly.
TUNISIA_BOX = (7.5, 30.2, 11.6, 37.6)
NEEDS = ("mobility", "sensory", "vision", "hearing")
AREAS = ("overall", *NEEDS)
STATUSES = ("published", "visited", "visit_planned", "pending", "rejected")
PUBLISHED_STATUS = "published"
# The visit is done. Its scores are suggested only: an admin must still confirm them.
VISITED_STATUS = "visited"
EXAMPLE_WORD = "Exemple"


class SampleDataError(Exception):
    """Raised before anything is written, or when a change would touch data that is not sample data."""


@dataclass
class Place:
    key: str
    name: str
    category: str
    city: str
    address: str
    description: str
    longitude: float
    latitude: float
    status: str
    request_message: str
    rejection_reason: str | None
    criteria: dict[str, dict[str, Any]]
    scores: dict[str, dict[str, Any]]
    promo_code: dict[str, str] | None = None
    reviews: list[dict[str, Any]] = field(default_factory=list)
    # What the business says has changed since the visit. Makes an update request that waits for an answer.
    update_request: str | None = None
    # Key of the place whose account also owns this one. By default each place has its own account.
    owner: str | None = None

    @property
    def owner_email(self) -> str:
        return f"owner-{self.owner or self.key}{SAMPLE_DOMAIN}"


@dataclass
class Person:
    key: str
    display_name: str
    language: str = "fr"

    @property
    def email(self) -> str:
        return f"{self.key}{SAMPLE_DOMAIN}"


@dataclass
class SampleData:
    admin_email: str
    admin_name: str
    associations: list[Person] = field(default_factory=list)
    users: list[Person] = field(default_factory=list)
    places: list[Place] = field(default_factory=list)


def haversine_km(longitude1: float, latitude1: float, longitude2: float, latitude2: float) -> float:
    lon1, lat1, lon2, lat2 = map(math.radians, (longitude1, latitude1, longitude2, latitude2))
    a = math.sin((lat2 - lat1) / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin((lon2 - lon1) / 2) ** 2
    return 2 * 6371 * math.asin(math.sqrt(a))


def _fail(place: str, message: str) -> None:
    raise SampleDataError(f"places.json, '{place}': {message}")


def _check_place(raw: dict[str, Any]) -> Place:
    key = raw.get("key", "")
    place = Place(
        key=key,
        name=raw.get("name", ""),
        category=raw.get("category", ""),
        city=raw.get("city", ""),
        address=raw.get("address", ""),
        description=raw.get("description", ""),
        longitude=raw.get("longitude"),
        latitude=raw.get("latitude"),
        status=raw.get("status", ""),
        request_message=raw.get("request_message", ""),
        rejection_reason=raw.get("rejection_reason"),
        criteria=raw.get("criteria", {}),
        scores=raw.get("scores", {}),
        promo_code=raw.get("promo_code"),
        reviews=raw.get("reviews", []),
        update_request=raw.get("update_request"),
        owner=raw.get("owner"),
    )
    if not key or any(character.isspace() for character in key):
        _fail(key, "'key' is needed, without spaces.")
    if place.promo_code is not None and not (place.promo_code.get("code") and place.promo_code.get("description")):
        _fail(key, "a promo code needs a 'code' and a 'description'.")
    if EXAMPLE_WORD not in place.name:
        _fail(key, f"the name must contain '{EXAMPLE_WORD}' (sample data is clearly fictional).")
    if place.category not in CATEGORIES:
        _fail(key, f"'category' must be one of {', '.join(CATEGORIES)}.")
    if place.city not in CITY_CENTRES:
        _fail(key, f"'city' must be one of {', '.join(CITY_CENTRES)}.")
    if "phone" in raw:
        _fail(key, "no phone number: sample places have none.")
    if place.status not in STATUSES:
        _fail(key, f"'status' must be one of {', '.join(STATUSES)}.")
    if not place.address or not place.description or not place.request_message:
        _fail(key, "'address', 'description' and 'request_message' are needed.")
    west, south, east, north = TUNISIA_BOX
    if place.longitude is None or place.latitude is None:
        _fail(key, "'longitude' and 'latitude' are needed.")
    if not (west <= place.longitude <= east and south <= place.latitude <= north):
        _fail(key, "the position is outside Tunisia.")
    centre_lon, centre_lat = CITY_CENTRES[place.city]
    if haversine_km(place.longitude, place.latitude, centre_lon, centre_lat) > MAX_DISTANCE_KM:
        _fail(key, f"the position is more than {MAX_DISTANCE_KM} km from {place.city}.")
    if place.status == "rejected" and not place.rejection_reason:
        _fail(key, "a rejected place needs a 'rejection_reason'.")
    if place.status != "rejected" and place.rejection_reason:
        _fail(key, "only a rejected place has a 'rejection_reason'.")
    if place.status in (PUBLISHED_STATUS, VISITED_STATUS):
        _check_audit(place)
    elif place.criteria or place.scores:
        _fail(key, "only a visited or published place has criteria and scores.")
    if place.status != PUBLISHED_STATUS and (place.reviews or place.update_request):
        _fail(key, "only a published place has reviews or an update request.")
    return place


def _check_audit(place: Place) -> None:
    expected_criteria = {code.value for code in CriterionCode}
    if set(place.criteria) != expected_criteria:
        missing = sorted(expected_criteria - set(place.criteria))
        extra = sorted(set(place.criteria) - expected_criteria)
        _fail(place.key, f"the ten criteria are needed (missing: {missing}, unknown: {extra}).")
    for code, item in place.criteria.items():
        if item.get("result") not in {result.value for result in ResultCode}:
            _fail(place.key, f"criterion '{code}' has an unknown result.")
        if not item.get("note"):
            _fail(place.key, f"criterion '{code}' needs a 'note'.")
        if "details" in item and not isinstance(item["details"], dict):
            _fail(place.key, f"criterion '{code}': 'details' must be an object.")
    if set(place.scores) != set(AREAS):
        _fail(place.key, "the five scores are needed: overall, mobility, sensory, vision, hearing.")
    for area, item in place.scores.items():
        value = item.get("value")
        if not isinstance(value, (int, float)) or not 0 <= value <= 10 or round(value, 1) != value:
            _fail(place.key, f"score '{area}' must be a number from 0 to 10 with one decimal at most.")
        if not item.get("reason"):
            _fail(place.key, f"score '{area}' needs a 'reason'.")


def _check_reviews(place: Place, authors: set[str]) -> None:
    for review in place.reviews:
        people = {review.get("author")} | ({review["reported"]["by"]} if "reported" in review else set())
        if not people <= authors:
            _fail(place.key, f"a review uses an unknown person: {people - authors}.")
        if review.get("stars") not in range(1, 6) or not isinstance(review.get("days_ago"), int):
            _fail(place.key, "a review needs 'stars' from 1 to 5 and 'days_ago'.")
        for need, answer in review.get("access", {}).items():
            if need not in VisitorNeed or answer not in AccessAnswer:
                _fail(place.key, f"a review has an unknown 'access' answer: {need}, {answer}.")
        try:
            ensure_comment_allowed(review.get("comment") or "")
        except ApiError:
            _fail(place.key, "a review has a word that the app refuses.")


def read_sample_data(path: Path = DATA_FILE) -> SampleData:
    """Reads and checks places.json. Raises SampleDataError before anything is written."""
    try:
        raw = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        raise SampleDataError(f"Cannot read {path}: {error}") from error
    admin = raw.get("admin", {})
    if not str(admin.get("email", "")).endswith(SAMPLE_DOMAIN):
        raise SampleDataError(f"The admin email must end with {SAMPLE_DOMAIN}.")
    data = SampleData(
        admin["email"],
        admin["display_name"],
        [Person(**item) for item in raw.get("associations", [])],
        [Person(**item) for item in raw.get("users", [])],
    )
    if not data.associations:
        raise SampleDataError("places.json needs an association member: they carry out the visits.")
    authors = {person.key for person in data.users}
    keys = set()
    for item in raw.get("places", []):
        place = _check_place(item)
        if place.key in keys:
            _fail(place.key, "the key is used twice.")
        keys.add(place.key)
        _check_reviews(place, authors)
        data.places.append(place)
    if not data.places:
        raise SampleDataError("places.json has no place.")
    for place in data.places:
        if place.owner and place.owner not in keys:
            _fail(place.key, f"'owner' is not the key of a place: {place.owner}.")
    return data


def check_environment(allow_non_local: bool) -> None:
    if settings.environment.strip().lower() != "local" and not allow_non_local:
        raise SampleDataError(
            f"ENVIRONMENT is '{settings.environment}', not 'local'. Sample data is refused. "
            "Pass --allow-non-local only if you really mean it."
        )


# Identifiers are fixed, so loading again updates the same rows instead of adding new ones.


def _id(kind: str, key: str) -> uuid.UUID:
    return uuid.uuid5(uuid.NAMESPACE_URL, f"dauphine-ey-sample:{kind}:{key}")


def _check_ontology(session: Session) -> None:
    count = session.scalar(select(func.count()).select_from(CriterionResult))
    if not count:
        raise SampleDataError("The ontology is not loaded. Run: python -m app.ontology.load")


def _check_not_real(session: Session, kind: str, model, identifier: uuid.UUID, message: str) -> None:
    """Refuses to reuse an identifier that belongs to data which is not sample data."""
    row = session.get(model, identifier)
    if row is not None and not getattr(row, "is_sample", True):
        raise SampleDataError(f"{kind}: {message}")


@functools.cache  # Hashing is slow on purpose: the sample accounts share one password that nobody knows.
def _random_password_hash() -> str:
    # Nobody knows this password: it is discarded. Use --set-password to log in to the sample accounts.
    return hash_password(secrets.token_urlsafe(32))


def _position(place: Place) -> str:
    return f"SRID=4326;POINT({place.longitude} {place.latitude})"


def _upsert_account(session: Session, email: str, role: Role, display_name: str, password_hash: str | None) -> Account:
    account_id = _id("account", email)
    account = session.get(Account, account_id)
    if account is None:
        existing = session.scalar(select(Account).where(func.lower(Account.email) == email.lower()))
        if existing is not None:
            raise SampleDataError(f"An account already uses {email} and it is not a sample account.")
        account = Account(id=account_id, email=email, role=role, password_hash=password_hash or _random_password_hash())
        session.add(account)
    account.display_name = display_name
    account.role = role
    if password_hash is not None:
        account.password_hash = password_hash
    return account


def load_sample(session: Session, data: SampleData | None = None, *, password: str | None = None,
                allow_non_local: bool = False, only_missing: bool = False) -> dict[str, int]:
    """Adds or updates the sample places, accounts, requests and audits. One transaction: commits only at the end.

    With `only_missing`, the sample places already there are left exactly as they are.
    """
    check_environment(allow_non_local)
    data = data or read_sample_data()
    _check_ontology(session)
    try:
        password_hash = hash_password(password) if password else None
        _upsert_account(session, data.admin_email, Role.ADMIN, data.admin_name, password_hash)

        def person_accounts(people: list[Person], role: Role) -> dict[str, Account]:
            accounts = {}
            for person in people:
                account = _upsert_account(session, person.email, role, person.display_name, password_hash)
                account.language = person.language
                accounts[person.key] = account
            return accounts

        members = list(person_accounts(data.associations, Role.ASSOCIATION).values())
        people = person_accounts(data.users, Role.USER)
        session.flush()
        now = datetime.now(UTC)
        names = {place.key: place.name for place in data.places}
        there = set(session.scalars(select(Establishment.id).where(Establishment.is_sample))) if only_missing else set()
        for number, place in enumerate(data.places):
            if _id("establishment", place.key) in there:
                continue
            owner = _upsert_account(
                session, place.owner_email, Role.BUSINESS, names[place.owner or place.key], password_hash
            )
            # The visits are in the past, at different dates, and always before the reviews.
            published = place.status == PUBLISHED_STATUS
            published_on = now - timedelta(days=30 + 3 * number)
            session.flush()
            establishment_id = _id("establishment", place.key)
            _check_not_real(session, "establishment", Establishment, establishment_id, "this identifier is not sample data.")
            establishment = session.get(Establishment, establishment_id)
            if establishment is None:
                establishment = Establishment(id=establishment_id, is_sample=True)
                session.add(establishment)
            establishment.owner_id = owner.id
            establishment.name = place.name
            establishment.category = place.category
            establishment.description = place.description
            establishment.address = place.address
            establishment.city = place.city
            establishment.phone = None
            establishment.position = _position(place)
            establishment.visible_on_map = place.status == PUBLISHED_STATUS
            establishment.is_sample = True
            session.flush()

            request_id = _id("request", place.key)
            request = session.get(Request, request_id)
            if request is None:
                request = Request(id=request_id, published_at=None)
                session.add(request)
            request.establishment_id = establishment.id
            request.type = RequestType.OPENING
            request.status = RequestStatus(place.status)
            request.message = place.request_message
            request.rejection_reason = place.rejection_reason
            request.published_at = published_on if published else None
            request.created_at = published_on - timedelta(days=12) if published else now - timedelta(days=3 + number % 4)
            establishment.created_at = request.created_at
            session.flush()

            # The first member has the visits that are still open, so one login shows them all.
            member = members[number % len(members)] if published else members[0]
            _write_audit(session, place, request, member.id, published_on if published else now)
            _write_promo_code(session, place, establishment.id)
            _write_reviews(session, place, establishment.id, people, now)
            _write_update_request(session, place, establishment.id, now)
        session.commit()
    except Exception:
        session.rollback()
        raise
    return {
        "places": len(data.places),
        "published": sum(place.status == PUBLISHED_STATUS for place in data.places),
        "accounts": len({place.owner_email for place in data.places}) + len(members) + len(people) + 1,
    }


def _write_promo_code(session: Session, place: Place, establishment_id: uuid.UUID) -> None:
    """One code without dates. A code added by hand on a sample place is left alone."""
    promo_id = _id("promo", place.key)
    session.execute(delete(PromoCode).where(PromoCode.id == promo_id))
    if place.promo_code:
        session.add(
            PromoCode(
                id=promo_id,
                establishment_id=establishment_id,
                code=place.promo_code["code"],
                description=place.promo_code["description"],
            )
        )
    session.flush()


def _review_ids(place: Place) -> list[uuid.UUID]:
    return [_id("review", f"{place.key}:{number}") for number in range(len(place.reviews))]


def _write_reviews(
    session: Session, place: Place, establishment_id: uuid.UUID, people: dict[str, Account], now: datetime
) -> None:
    """The example reviews of a place. Reviews written in the app are left alone."""
    identifiers = _review_ids(place)
    session.execute(delete(Review).where(Review.id.in_(identifiers)))
    for identifier, item in zip(identifiers, place.reviews):
        session.add(
            Review(
                id=identifier,
                establishment_id=establishment_id,
                account_id=people[item["author"]].id,
                stars=item["stars"],
                comment=item.get("comment"),
                access=item.get("access", {}),
                created_at=now - timedelta(days=item["days_ago"]),
            )
        )
        session.flush()
        if report := item.get("reported"):
            session.add(
                ReviewReport(review_id=identifier, account_id=people[report["by"]].id, reason=report["reason"])
            )
    session.flush()


def _write_update_request(session: Session, place: Place, establishment_id: uuid.UUID, now: datetime) -> None:
    """Waiting again after each load, as at the start of the demo: a visit made for it in a past demo is removed."""
    identifier = _id("update-request", place.key)
    session.execute(delete(Request).where(Request.id == identifier))
    if place.update_request:
        session.add(
            Request(
                id=identifier,
                establishment_id=establishment_id,
                type=RequestType.UPDATE,
                status=RequestStatus.PENDING,
                message=place.update_request,
                created_at=now - timedelta(days=1),
            )
        )
    session.flush()


def _write_audit(session: Session, place: Place, request: Request, auditor_id: uuid.UUID, now: datetime) -> None:
    audit_id = _id("audit", place.key)
    if place.status not in (PUBLISHED_STATUS, VISITED_STATUS, "visit_planned"):
        session.execute(delete(Audit).where(Audit.id == audit_id))
        return
    audit = session.get(Audit, audit_id)
    if audit is None:
        audit = Audit(id=audit_id, request_id=request.id, auditor_id=auditor_id)
        session.add(audit)
    audit.auditor_id = auditor_id
    session.flush()
    session.execute(delete(Evidence).where(Evidence.audit_id == audit.id))
    session.execute(delete(Score).where(Score.audit_id == audit.id))
    if place.status == "visit_planned":
        audit.status = AuditStatus.PLANNED
        audit.planned_for = None
        audit.started_at = audit.finished_at = audit.confirmed_at = None
        session.flush()
        return
    confirmed = place.status == PUBLISHED_STATUS
    audit.status = AuditStatus.CONFIRMED if confirmed else AuditStatus.AWAITING_CONFIRMATION
    audit.started_at = now - timedelta(days=2, minutes=50)
    audit.finished_at = now - timedelta(days=2)
    audit.confirmed_at = now if confirmed else None
    session.flush()
    for code, item in place.criteria.items():
        session.add(
            Evidence(
                audit_id=audit.id,
                criterion_code=code,
                result_code=item["result"],
                note=item["note"],
                details=item.get("details", {}),
            )
        )
    for area, item in place.scores.items():
        value = Decimal(str(item["value"]))
        session.add(
            Score(
                audit_id=audit.id,
                need_code=None if area == "overall" else area,
                suggested_value=value,
                confirmed_value=value if confirmed else None,
                reason=item["reason"],
            )
        )
    session.flush()


def remove_sample(session: Session, *, allow_non_local: bool = False) -> dict[str, int]:
    """Removes every place marked as sample data, with its requests and audits. Other data is never touched.

    Refuses when a review or a promo code written in the app is on a sample place: those are not sample data, and
    removing the place would delete them.
    """
    check_environment(allow_non_local)
    try:
        sample_ids = select(Establishment.id).where(Establishment.is_sample.is_(True))
        known = read_sample_data().places
        own_codes = [_id("promo", place.key) for place in known]
        own_reviews = [identifier for place in known for identifier in _review_ids(place)]
        attached = session.scalar(
            select(func.count()).select_from(Review).where(
                Review.establishment_id.in_(sample_ids), Review.id.not_in(own_reviews)
            )
        ) + session.scalar(
            select(func.count())
            .select_from(PromoCode)
            .where(PromoCode.establishment_id.in_(sample_ids), PromoCode.id.not_in(own_codes))
        )
        if attached:
            raise SampleDataError(
                f"{attached} review(s) or promo code(s) are on sample places. They are not sample data, "
                "so nothing was removed."
            )
        places = session.execute(delete(Establishment).where(Establishment.is_sample.is_(True))).rowcount
        accounts = 0
        for account in session.scalars(select(Account).where(Account.email.like(f"%{SAMPLE_DOMAIN}"))).all():
            used = session.scalar(
                select(
                    exists().where(Establishment.owner_id == account.id)
                    | exists().where(Audit.auditor_id == account.id)
                    | exists().where(Review.account_id == account.id)
                )
            )
            if not used:
                session.delete(account)
                accounts += 1
        session.commit()
    except Exception:
        session.rollback()
        raise
    return {"places": places or 0, "accounts": accounts}


def set_easy_logins(session: Session, *, allow_non_local: bool = False) -> None:
    """Anyone can guess these: only for sample data, on your computer or for the time of a demo."""
    check_environment(allow_non_local)
    for word, name in EASY_LOGINS.items():
        # The identifier comes from the first address, so it still finds an account already renamed.
        account = session.get(Account, _id("account", f"{name}{SAMPLE_DOMAIN}"))
        if account is None:
            raise SampleDataError("Load the sample places first.")
        account.email, account.password_hash = f"{word}{SAMPLE_DOMAIN}", hash_password(word)
    session.commit()


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Load or remove the fictional sample places.")
    parser.add_argument("--remove", action="store_true", help="Remove the sample places only.")
    parser.add_argument(
        "--set-password", action="store_true",
        help="Ask for a password (not displayed) and set it for all the sample accounts.",
    )
    parser.add_argument("--easy-logins", action="store_true", help="Accounts user, business, association and admin.")
    parser.add_argument("--if-missing", action="store_true", help="Add only the sample places that are not there yet.")
    parser.add_argument(
        "--allow-non-local", action="store_true", help='Allow when ENVIRONMENT is not "local".'
    )
    arguments = parser.parse_args(argv)
    password = None
    if arguments.set_password and not arguments.remove:
        password = getpass.getpass("Password for the sample accounts: ")
        if password != getpass.getpass("Password again: "):
            sys.exit("The two passwords differ.")
        if len(password) < MIN_PASSWORD_LENGTH:
            sys.exit(f"The password needs at least {MIN_PASSWORD_LENGTH} characters.")
    try:
        with SessionLocal() as session:
            if arguments.remove:
                counts = remove_sample(session, allow_non_local=arguments.allow_non_local)
                print(f"Sample data removed: {counts['places']} places, {counts['accounts']} accounts.")
            else:
                counts = load_sample(
                    session,
                    password=password,
                    allow_non_local=arguments.allow_non_local,
                    only_missing=arguments.if_missing,
                )
                print(
                    f"Sample data loaded: {counts['places']} places ({counts['published']} published), "
                    f"{counts['accounts']} accounts."
                )
                _, alerts = watch_every_place(session)
                print(f"Reviews analysed: {alerts} new alert(s) for the admins.")
                if arguments.easy_logins:
                    set_easy_logins(session, allow_non_local=arguments.allow_non_local)
    except SampleDataError as error:
        sys.exit(str(error))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
