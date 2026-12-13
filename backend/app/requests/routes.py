import uuid
from typing import Annotated

from fastapi import APIRouter, Depends
from geoalchemy2 import Geometry
from sqlalchemy import cast, func, select
from sqlalchemy.orm import Session

from app import examples
from app.accounts.models import Account
from app.audits.models import Audit
from app.audits.schemas import AuditSummary, Auditor
from app.database import get_session
from app.enums import OPEN_STATUSES, RequestStatus, RequestType, Role
from app.errors import ApiError, documented
from app.establishments.models import Establishment
from app.establishments.schemas import AdminEstablishment
from app.requests.models import Request
from app.requests.schemas import (
    AdminRequest,
    AdminRequestDetails,
    BusinessRequest,
    OpeningRequest,
    RequestBusiness,
    StatusChange,
    UpdateRequest,
)
from app.schemas import EstablishmentName, Page, PagingQuery
from app.security import admin_only, business_only, current_account

business_router = APIRouter(prefix="/business", tags=["Business: requests"], dependencies=[business_only])
admin_router = APIRouter(prefix="/admin/requests", tags=["Admin: requests"], dependencies=[admin_only])

Db = Annotated[Session, Depends(get_session)]
Current = Annotated[Account, Depends(current_account)]


def _not_found() -> ApiError:
    return ApiError(404, "not_found", "No such item.")


@business_router.post(
    "/opening-requests",
    status_code=201,
    responses=documented(examples.BUSINESS_REQUEST, 401, 403, status=201, built=True),
)
def send_opening_request(body: OpeningRequest, account: Current, session: Db) -> BusinessRequest:
    """Creates the establishment, hidden from the map, and its opening request."""
    data = body.establishment
    place = Establishment(
        owner_id=account.id,
        name=data.name,
        category=data.category,
        description=data.description,
        address=data.address,
        city=data.city,
        phone=data.phone,
        position=f"SRID=4326;POINT({data.position.longitude} {data.position.latitude})",
    )
    session.add(place)
    session.flush()
    request = Request(establishment_id=place.id, type=RequestType.OPENING, message=body.message)
    session.add(request)
    session.commit()
    session.refresh(request)
    return BusinessRequest.build(request, place)


@business_router.post(
    "/establishments/{establishment_id}/update-requests",
    status_code=201,
    responses=documented(examples.NEW_UPDATE_REQUEST, 401, 403, 404, 409, status=201, built=True),
)
def send_update_request(
    establishment_id: uuid.UUID, body: UpdateRequest, account: Current, session: Db
) -> BusinessRequest:
    """Asks for a new visit. The current scores stay on the map until new ones are confirmed.

    Answers 409 while another request is `pending`. The answer is the same at every stage.
    """
    # The lock makes two update requests sent at the same moment wait for each other.
    place = session.scalar(
        select(Establishment)
        .where(Establishment.id == establishment_id, Establishment.owner_id == account.id)
        .with_for_update()
    )
    if place is None:
        raise _not_found()
    statuses = set(session.scalars(select(Request.status).where(Request.establishment_id == place.id, Request.from_monitoring.is_(False))))
    if statuses & set(OPEN_STATUSES):
        # Same words whether the request is pending, planned or visited (D-30).
        raise ApiError(409, "conflict", "Another request for this establishment is still pending.")
    if RequestStatus.PUBLISHED not in statuses:
        raise ApiError(409, "conflict", "This establishment has no published request yet.")
    request = Request(establishment_id=place.id, type=RequestType.UPDATE, message=body.services_added)
    session.add(request)
    session.commit()
    session.refresh(request)
    return BusinessRequest.build(request, place)


@business_router.get(
    "/requests",
    responses=documented(
        examples.page(examples.BUSINESS_REQUEST, examples.REJECTED_BUSINESS_REQUEST), 401, 403, built=True
    ),
)
def list_own_requests(
    paging: PagingQuery, account: Current, session: Db, establishment_id: uuid.UUID | None = None
) -> Page[BusinessRequest]:
    """Newest first, by sending date. A request stays `pending` until it is published or rejected."""
    query = (
        select(Request, Establishment)
        .join(Establishment, Establishment.id == Request.establishment_id)
        .where(Establishment.owner_id == account.id, Request.from_monitoring.is_(False))
    )
    if establishment_id:
        query = query.where(Establishment.id == establishment_id)
    total = session.scalar(select(func.count()).select_from(query.subquery()))
    rows = session.execute(
        # Never by updated_at: it changes when a visit is planned.
        query.order_by(Request.created_at.desc(), Request.id.desc()).limit(paging.limit).offset(paging.offset)
    ).all()
    return Page(items=[BusinessRequest.build(request, place) for request, place in rows], total=total)


@business_router.get(
    "/requests/{request_id}", responses=documented(examples.BUSINESS_REQUEST, 401, 403, 404, built=True)
)
def get_own_request(request_id: uuid.UUID, account: Current, session: Db) -> BusinessRequest:
    row = session.execute(
        select(Request, Establishment)
        .join(Establishment, Establishment.id == Request.establishment_id)
        .where(Request.id == request_id, Establishment.owner_id == account.id, Request.from_monitoring.is_(False))
    ).first()
    if row is None:
        raise _not_found()
    return BusinessRequest.build(*row)


def _admin_request(request: Request, place: Establishment, owner: Account) -> dict:
    return {
        "id": request.id,
        "establishment": EstablishmentName.model_validate(place, from_attributes=True),
        "business": RequestBusiness(id=owner.id, display_name=owner.display_name, email=owner.email),
        "type": request.type,
        "status": request.status,
        "created_at": request.created_at,
        "updated_at": request.updated_at,
    }


def _admin_query():
    return (
        select(Request, Establishment, Account)
        .join(Establishment, Establishment.id == Request.establishment_id)
        .join(Account, Account.id == Establishment.owner_id)
    )


def _details(session: Session, request: Request, place: Establishment, owner: Account) -> AdminRequestDetails:
    row = session.execute(
        select(Audit, Account.display_name).join(Account, Account.id == Audit.auditor_id).where(Audit.request_id == request.id)
    ).first()
    audit = None
    if row:
        audit_row, auditor_name = row
        audit = AuditSummary(
            id=audit_row.id,
            request_id=request.id,
            status=audit_row.status,
            auditor=Auditor(id=audit_row.auditor_id, display_name=auditor_name),
            planned_for=audit_row.planned_for,
            started_at=audit_row.started_at,
            finished_at=audit_row.finished_at,
            confirmed_at=audit_row.confirmed_at,
        )
    longitude, latitude = session.execute(
        select(
            func.ST_X(cast(Establishment.position, Geometry(srid=4326))),
            func.ST_Y(cast(Establishment.position, Geometry(srid=4326))),
        ).where(Establishment.id == place.id)
    ).one()
    return AdminRequestDetails(
        **_admin_request(request, place, owner) | {
            "establishment": AdminEstablishment(
                id=place.id,
                name=place.name,
                category=place.category,
                city=place.city,
                position={"longitude": longitude, "latitude": latitude},
                address=place.address,
                phone=place.phone,
                description=place.description,
                visible_on_map=place.visible_on_map,
                owner_id=place.owner_id,
            )
        },
        message=request.message,
        rejection_reason=request.rejection_reason,
        published_at=request.published_at,
        audit=audit,
    )


@admin_router.get("", responses=documented(examples.page(examples.ADMIN_REQUEST), 401, 403, built=True))
def list_requests(
    paging: PagingQuery, session: Db, status: RequestStatus | None = None, type: RequestType | None = None
) -> Page[AdminRequest]:
    """Newest first."""
    query = _admin_query()
    if status:
        query = query.where(Request.status == status)
    if type:
        query = query.where(Request.type == type)
    total = session.scalar(select(func.count()).select_from(query.subquery()))
    rows = session.execute(
        query.order_by(Request.created_at.desc(), Request.id.desc()).limit(paging.limit).offset(paging.offset)
    ).all()
    return Page(items=[AdminRequest(**_admin_request(*row)) for row in rows], total=total)


@admin_router.get(
    "/{request_id}", responses=documented(examples.ADMIN_REQUEST_DETAILS, 401, 403, 404, built=True)
)
def get_request(request_id: uuid.UUID, session: Db) -> AdminRequestDetails:
    row = session.execute(_admin_query().where(Request.id == request_id)).first()
    if row is None:
        raise _not_found()
    return _details(session, *row)


@admin_router.post(
    "/{request_id}/status",
    responses=documented(examples.ADMIN_REQUEST_DETAILS, 401, 403, 404, 409, built=True),
)
def change_request_status(
    request_id: uuid.UUID, body: StatusChange, admin: Current, session: Db
) -> AdminRequestDetails:
    """Plans the visit, which creates the audit, or rejects the request with a reason.

    A visit can be planned only for a `pending` request. A request can be rejected until it is
    published or rejected. Anything else answers 409.
    """
    row = session.execute(_admin_query().where(Request.id == request_id).with_for_update(of=Request)).first()
    if row is None:
        raise _not_found()
    request, place, owner = row
    if body.status == RequestStatus.VISIT_PLANNED:
        if request.status != RequestStatus.PENDING:
            raise ApiError(409, "conflict", f"A visit cannot be planned for a {request.status} request.")
        auditor_id = body.auditor_id or admin.id
        auditor = session.get(Account, auditor_id)
        if auditor is None or auditor.role not in (Role.ADMIN, Role.ASSOCIATION):
            raise ApiError(422, "invalid_input", "auditor_id must be the id of an admin or association account.")
        session.add(Audit(request_id=request.id, auditor_id=auditor_id, planned_for=body.planned_for))
        request.status = RequestStatus.VISIT_PLANNED
    else:
        if request.status not in OPEN_STATUSES:
            raise ApiError(409, "conflict", f"A {request.status} request cannot be rejected.")
        request.status = RequestStatus.REJECTED
        request.rejection_reason = body.rejection_reason
    session.commit()
    return _details(session, request, place, owner)
