"""Loads fictional sample places into the database. Can be run again safely.

    python -m app.sample.load                    add or update the sample places
    python -m app.sample.load --set-password     same, and asks for a password for the sample accounts
    python -m app.sample.load --remove           removes the sample places only
    python -m app.sample.load --allow-non-local  needed when ENVIRONMENT is not "local"

Only rows marked as sample data are ever changed or removed. Data is read from places.json.
"""

import argparse
import getpass
import json
import math
import secrets
import sys
import uuid
from dataclasses import dataclass, field
from datetime import UTC, datetime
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
from app.enums import AuditStatus, CriterionCode, RequestStatus, RequestType, ResultCode, Role
from app.establishments.models import Establishment
from app.ontology.models import CriterionResult
from app.requests.models import Request
from app.reviews.models import Review
from app.promo_codes.models import PromoCode
from app.security import hash_password

DATA_FILE = Path(__file__).with_name("places.json")

# Sample accounts are the ones with this email domain. Nothing else is ever changed or removed.
SAMPLE_DOMAIN = "@sample.example"
CATEGORIES = ("cafe", "restaurant", "shop", "museum")
# Centre of each city, and the largest distance allowed from it for a sample place.
CITY_CENTRES = {"Tunis": (10.1815, 36.8065), "Ariana": (10.1647, 36.8625), "Ben Arous": (10.2189, 36.7533)}
MAX_DISTANCE_KM = 6
# Longitude and latitude of Tunisia, roughly.
TUNISIA_BOX = (7.5, 30.2, 11.6, 37.6)
NEEDS = ("mobility", "sensory", "vision", "hearing")
AREAS = ("overall", *NEEDS)
STATUSES = ("published", "visit_planned", "pending", "rejected")
PUBLISHED_STATUS = "published"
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

    @property
    def owner_email(self) -> str:
        return f"owner-{self.key}{SAMPLE_DOMAIN}"


@dataclass
class SampleData:
    auditor_email: str
    auditor_name: str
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
    if place.status == PUBLISHED_STATUS:
        _check_audit(place)
    elif place.criteria or place.scores:
        _fail(key, "only a published place has criteria and scores.")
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


def read_sample_data(path: Path = DATA_FILE) -> SampleData:
    """Reads and checks places.json. Raises SampleDataError before anything is written."""
    try:
        raw = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        raise SampleDataError(f"Cannot read {path}: {error}") from error
    auditor = raw.get("auditor", {})
    if not str(auditor.get("email", "")).endswith(SAMPLE_DOMAIN):
        raise SampleDataError(f"The auditor email must end with {SAMPLE_DOMAIN}.")
    data = SampleData(auditor_email=auditor["email"], auditor_name=auditor["display_name"])
    keys = set()
    for item in raw.get("places", []):
        place = _check_place(item)
        if place.key in keys:
            _fail(place.key, "the key is used twice.")
        keys.add(place.key)
        data.places.append(place)
    if not data.places:
        raise SampleDataError("places.json has no place.")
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
                allow_non_local: bool = False) -> dict[str, int]:
    """Adds or updates the sample places, accounts, requests and audits. One transaction: commits only at the end."""
    check_environment(allow_non_local)
    data = data or read_sample_data()
    _check_ontology(session)
    try:
        password_hash = hash_password(password) if password else None
        auditor = _upsert_account(session, data.auditor_email, Role.ADMIN, data.auditor_name, password_hash)
        session.flush()
        now = datetime.now(UTC)
        for place in data.places:
            owner = _upsert_account(session, place.owner_email, Role.BUSINESS, place.name, password_hash)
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
            if place.status == PUBLISHED_STATUS and request.published_at is None:
                request.published_at = now
            session.flush()

            _write_audit(session, place, request, auditor.id, now)
            _write_promo_code(session, place, establishment.id)
        session.commit()
    except Exception:
        session.rollback()
        raise
    return {
        "places": len(data.places),
        "published": sum(place.status == PUBLISHED_STATUS for place in data.places),
        "accounts": len(data.places) + 1,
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


def _write_audit(session: Session, place: Place, request: Request, auditor_id: uuid.UUID, now: datetime) -> None:
    audit_id = _id("audit", place.key)
    if place.status not in (PUBLISHED_STATUS, "visit_planned"):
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
    audit.status = AuditStatus.CONFIRMED
    audit.started_at = audit.finished_at = now
    audit.confirmed_at = now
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
                confirmed_value=value,
                reason=item["reason"],
            )
        )
    session.flush()


def remove_sample(session: Session, *, allow_non_local: bool = False) -> dict[str, int]:
    """Removes every place marked as sample data, with its requests and audits. Other data is never touched.

    Refuses when a review or a promo code is attached to a sample place: those are not sample data, and
    removing the place would delete them.
    """
    check_environment(allow_non_local)
    try:
        sample_ids = select(Establishment.id).where(Establishment.is_sample.is_(True))
        own_codes = [_id("promo", place.key) for place in read_sample_data().places]
        attached = session.scalar(
            select(func.count()).select_from(Review).where(Review.establishment_id.in_(sample_ids))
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


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Load or remove the fictional sample places.")
    parser.add_argument("--remove", action="store_true", help="Remove the sample places only.")
    parser.add_argument(
        "--set-password", action="store_true",
        help="Ask for a password (not displayed) and set it for the sample business and admin accounts.",
    )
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
                )
                print(
                    f"Sample data loaded: {counts['places']} places ({counts['published']} published), "
                    f"{counts['accounts']} accounts."
                )
    except SampleDataError as error:
        sys.exit(str(error))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
