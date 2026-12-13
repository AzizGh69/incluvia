from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import health
from app.accounts import routes as accounts
from app.ai import routes as ai
from app.audits import routes as audits
from app.body_limit import BodyLimit
from app.config import settings
from app.contract import keep_null_fields_in_examples
from app.errors import add_error_handlers, error_doc
from app.establishments import routes as establishments
from app.images.clean import MAX_BYTES
from app.insights import routes as insights
from app.monitoring import routes as monitoring
from app.ontology import routes as ontology
from app.promo_codes import routes as promo_codes
from app.requests import routes as requests
from app.reviews import routes as reviews

DESCRIPTION = """
The contract between the backend and the three interfaces.

- Routes under `/api/admin` are for admins, `/api/business` for businesses, `/api/association` for association
  members, who carry out the visits given to them. The others are public,
  except the ones marked with a lock.
- A route that is not built yet answers **501**. Use its example response as fake data.
- Every error has the same format: test its `code`.
- Languages are `fr`, `ar`, `en`, and Tunisian Derja as `aeb-Arab` (Arabic script) or `aeb-Latn` (Latin script).
"""

app = FastAPI(
    title="Dauphine-Ey API",
    version="0.1.0",
    description=DESCRIPTION,
    docs_url="/api/docs",
    redoc_url=None,
    openapi_url="/api/openapi.json",
    # Short names, such as "log_in", for tools that generate a client.
    generate_unique_id_function=lambda route: route.name,
)
# A little more than the largest image, for the rest of the form. Added before CORS, so that a browser can read the refusal.
app.add_middleware(BodyLimit, max_bytes=MAX_BYTES + 1024 * 1024)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in settings.cors_origins.split(",") if origin.strip()],
    allow_methods=["*"],
    allow_headers=["*"],
)
add_error_handlers(app)

api = APIRouter(responses={422: error_doc(422)})
for router in (
    accounts.router,
    ontology.router,
    establishments.router,
    reviews.router,
    reviews.image_router,
    ai.router,
    establishments.business_router,
    requests.business_router,
    audits.business_router,
    reviews.business_router,
    promo_codes.business_router,
    audits.association_router,
    audits.own_visit_router,
    accounts.admin_router,
    requests.admin_router,
    audits.admin_router,
    reviews.admin_router,
    monitoring.router,
    insights.router,
):
    api.include_router(router)

app.include_router(health.router, prefix="/api")
app.include_router(api, prefix="/api")
keep_null_fields_in_examples(app)
