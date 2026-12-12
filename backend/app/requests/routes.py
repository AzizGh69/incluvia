import uuid

from fastapi import APIRouter

from app import examples
from app.enums import RequestStatus, RequestType
from app.errors import documented, not_built
from app.requests.schemas import (
    AdminRequest,
    AdminRequestDetails,
    BusinessRequest,
    OpeningRequest,
    StatusChange,
    UpdateRequest,
)
from app.schemas import Page, PagingQuery
from app.security import admin_only, business_only

business_router = APIRouter(prefix="/business", tags=["Business: requests"], dependencies=[business_only])
admin_router = APIRouter(prefix="/admin/requests", tags=["Admin: requests"], dependencies=[admin_only])


@business_router.post(
    "/opening-requests",
    status_code=201,
    responses=documented(examples.BUSINESS_REQUEST, 401, 403, status=201),
)
def send_opening_request(body: OpeningRequest) -> BusinessRequest:
    """Creates the establishment, hidden from the map, and its opening request."""
    not_built("Opening requests")


@business_router.post(
    "/establishments/{establishment_id}/update-requests",
    status_code=201,
    responses=documented(examples.NEW_UPDATE_REQUEST, 401, 403, 404, 409, status=201),
)
def send_update_request(establishment_id: uuid.UUID, body: UpdateRequest) -> BusinessRequest:
    """Asks for a new visit. The current scores stay on the map until new ones are confirmed.

    Answers 409 while another request is `pending`. The answer is the same at every stage.
    """
    not_built("Update requests")


@business_router.get(
    "/requests",
    responses=documented(
        examples.page(examples.BUSINESS_REQUEST, examples.REJECTED_BUSINESS_REQUEST), 401, 403
    ),
)
def list_own_requests(
    paging: PagingQuery, establishment_id: uuid.UUID | None = None
) -> Page[BusinessRequest]:
    """Newest first, by sending date. A request stays `pending` until it is published or rejected."""
    not_built("The list of your requests")


@business_router.get("/requests/{request_id}", responses=documented(examples.BUSINESS_REQUEST, 401, 403, 404))
def get_own_request(request_id: uuid.UUID) -> BusinessRequest:
    not_built("Your request")


@admin_router.get("", responses=documented(examples.page(examples.ADMIN_REQUEST), 401, 403))
def list_requests(
    paging: PagingQuery, status: RequestStatus | None = None, type: RequestType | None = None
) -> Page[AdminRequest]:
    not_built("The list of requests")


@admin_router.get("/{request_id}", responses=documented(examples.ADMIN_REQUEST_DETAILS, 401, 403, 404))
def get_request(request_id: uuid.UUID) -> AdminRequestDetails:
    not_built("Request details")


@admin_router.post(
    "/{request_id}/status", responses=documented(examples.ADMIN_REQUEST_DETAILS, 401, 403, 404, 409)
)
def change_request_status(request_id: uuid.UUID, body: StatusChange) -> AdminRequestDetails:
    """Plans the visit, which creates the audit, or rejects the request with a reason."""
    not_built("Changing a status")
