"""Example responses shown in the API documentation. A test checks them against the response models.

All of it is fictional, and the places are marked as sample data.
"""

from app.ontology.content import CRITERIA, NEEDS, RESULTS

BUSINESS_ID = "10000000-0000-4000-8000-000000000001"
ADMIN_ID = "10000000-0000-4000-8000-000000000002"
CAFE_ID = "20000000-0000-4000-8000-000000000001"
RESTAURANT_ID = "20000000-0000-4000-8000-000000000002"
REQUEST_ID = "30000000-0000-4000-8000-000000000001"
REJECTED_REQUEST_ID = "30000000-0000-4000-8000-000000000002"
AUDIT_ID = "40000000-0000-4000-8000-000000000001"
AUDITOR_MESSAGE_ID = "50000000-0000-4000-8000-000000000001"
CHATBOT_MESSAGE_ID = "50000000-0000-4000-8000-000000000002"


def page(*items: dict) -> dict:
    return {"items": list(items), "total": len(items)}


# Accounts
ACCOUNT = {
    "id": BUSINESS_ID,
    "email": "cafe@example.com",
    "display_name": "Café Exemple",
    "role": "business",
    "language": "fr",
}
ACCOUNT_WITH_PASSWORD = {
    "account": {
        "id": "10000000-0000-4000-8000-000000000003",
        "email": "membre@example.com",
        "display_name": "Membre Exemple",
        "role": "association",
        "language": "fr",
    },
    "password": "only-an-exam-ple2",
}
SESSION = {"access_token": "example-token", "token_type": "bearer", "account": ACCOUNT}


# Ontology: the real content, so the interfaces can use it as fake data
def _names(fr: str, en: str, ar: str) -> dict:
    return {
        "fr": {"text": fr, "needs_review": False},
        "en": {"text": en, "needs_review": False},
        "ar": {"text": ar, "needs_review": True},
    }


ONTOLOGY = {
    "needs": [{"code": code, "names": _names(*names)} for code, names in NEEDS.items()],
    "criteria": [
        {
            "code": code,
            "names": _names(*item["names"]),
            "needs": list(item["needs"]),
            "results": list(RESULTS),
        }
        for code, item in CRITERIA.items()
    ],
    "results": [{"code": code, "names": _names(*names)} for code, names in RESULTS.items()],
}

# Places
CAFE_NAME = {"id": CAFE_ID, "name": "Café Exemple", "category": "cafe", "city": "Tunis"}
CAFE_SCORES = {"overall": 7, "mobility": 8, "sensory": 6.5, "vision": 5, "hearing": 7.5}
PROMO_CODE = {
    "id": "60000000-0000-4000-8000-000000000001",
    "code": "BIENVENUE10",
    "description": "10 % sur les boissons chaudes.",
    "valid_from": "2026-12-01",
    "valid_until": "2027-01-31",
}
CAFE_ON_MAP = CAFE_NAME | {
    "position": {"longitude": 10.1815, "latitude": 36.8065},
    "scores": CAFE_SCORES,
    "is_sample": True,
    "distance_m": None,
    "promo_codes": [PROMO_CODE],
}
RESTAURANT_ON_MAP = {
    "id": RESTAURANT_ID,
    "name": "Restaurant Modèle",
    "category": "restaurant",
    "city": "Sousse",
    "position": {"longitude": 10.6411, "latitude": 35.8256},
    "scores": {"overall": 5.5, "mobility": 3, "sensory": 7, "vision": 6, "hearing": 6},
    "is_sample": True,
    "distance_m": None,
    "promo_codes": [],
}


def finding(criterion: str, result: str, note: str | None, details: dict | None = None) -> dict:
    return {
        "criterion": criterion,
        "needs": list(CRITERIA[criterion]["needs"]),
        "result": result,
        "note": note,
        "details": details or {},
    }


RAMP = finding("wheelchair_ramps", "met", "Rampe large à l'entrée principale.")
ANIMALS = finding("animal_friendly", "met", "Chiens d'assistance acceptés.", {"service_dogs_accepted": True})
FINDINGS = [
    RAMP,
    finding("table_height", "met", "Plusieurs tables basses en salle."),
    finding("spacing", "partly_met", "Passage étroit près du comptoir."),
    finding("toilet_passage", "met", None),
    finding("sign_language", "not_met", None),
    finding("written_communication", "met", "Le personnel répond par écrit sur demande."),
    finding("visual_alerts", "partly_met", "Les commandes s'affichent sur un écran."),
    finding("braille_menu", "not_met", "Pas de menu en braille."),
    finding("ambiance", "partly_met", "Calme le matin, bruyant à midi."),
    ANIMALS,
]
CAFE_PLACE = {"address": "1 rue de l'Exemple", "phone": None, "description": "Café avec terrasse."}
CAFE_DETAILS = (
    CAFE_ON_MAP
    | CAFE_PLACE
    | {"criteria": FINDINGS, "review_count": 1, "average_stars": 4, "verified_by": "association"}
    | {
        "accessibility_feedback": {
            "scores": [
                {"need": "mobility", "score": 8.3, "people": 3},
                {"need": "vision", "score": None, "people": 1},
                {"need": "hearing", "score": None, "people": 0},
            ],
            "problems": [{"issue": "toilets", "people": 2}],
        }
    }
)
REVIEW = {
    "id": "70000000-0000-4000-8000-000000000001",
    "author_name": "Amal",
    "stars": 4,
    "comment": "Accueil patient et entrée facile en fauteuil.",
    "image_url": None,
    "created_at": "2026-12-11T14:30:00Z",
}

ADMIN_REVIEW = REVIEW | {
    "establishment": CAFE_NAME,
    "status": "visible",
    "reports": [
        {"reason": "Ce commentaire donne le nom d'un employé.", "created_at": "2026-12-12T09:00:00Z", "handled": False}
    ],
}

ALERT = {
    "id": "71000000-0000-4000-8000-000000000001",
    "establishment": CAFE_NAME,
    "business": {"id": BUSINESS_ID, "display_name": "Café Exemple", "email": "cafe@example.com"},
    "kind": "recurring_issue",
    "issue": "toilets",
    "priority": "high",
    "status": "new",
    "facts": {
        "people": 2, "days": 90, "contradicts": ["toilet_passage"], "recent_average": None, "previous_average": None,
        "previous_count": None, "chance": None,
    },
    "reviews": [
        {
            "id": REVIEW["id"], "author_name": "Amal", "stars": 2, "comment": "Bon café. Les toilettes étaient fermées.",
            "excerpt": "Les toilettes étaient fermées", "created_at": "2026-12-11T14:30:00Z", "status": "visible",
        }
    ],
    "note": None,
    "created_at": "2026-12-11T14:30:01Z",
    "latest_review_at": "2026-12-11T14:30:00Z",
    "closed_at": None,
    "request_id": None,
}

# Business
BUSINESS_CAFE = (
    CAFE_NAME
    | CAFE_PLACE
    | {"position": CAFE_ON_MAP["position"], "visible_on_map": True, "scores": CAFE_SCORES}
)
BUSINESS_REQUEST = {
    "id": REQUEST_ID,
    "establishment": CAFE_NAME,
    "type": "opening",
    "status": "pending",
    "message": "Nous avons installé une rampe cette année.",
    "rejection_reason": None,
    "sent_on": "2026-12-01",
    "published_on": None,
}
NEW_UPDATE_REQUEST = BUSINESS_REQUEST | {
    "type": "update",
    "message": "Menu en braille disponible depuis cette semaine.",
}
REJECTED_BUSINESS_REQUEST = BUSINESS_REQUEST | {
    "id": REJECTED_REQUEST_ID,
    "status": "rejected",
    "rejection_reason": "L'adresse indiquée n'existe pas.",
}
REPORT = {
    "request_id": REQUEST_ID,
    "request_type": "opening",
    "establishment": CAFE_NAME,
    "published_on": "2026-12-12",
    "scores": [
        {"area": "overall", "value": 7, "reason": "Entrée facile, mais peu d'aide pour les personnes aveugles."},
        {"area": "mobility", "value": 8, "reason": "Rampe et tables adaptées. Passage étroit au comptoir."},
        {"area": "sensory", "value": 6.5, "reason": "Calme le matin, bruyant à midi."},
        {"area": "vision", "value": 5, "reason": "Pas de menu en braille."},
        {"area": "hearing", "value": 7.5, "reason": "Communication écrite possible."},
    ],
    "criteria": FINDINGS,
}

# Admin
ADMIN_ACCOUNT = ACCOUNT | {
    "created_at": "2026-12-01T09:00:00Z",
    "establishment_count": 1,
    "pending_request_count": 1,
}
ADMIN_ACCOUNT_DETAILS = ADMIN_ACCOUNT | {
    "establishments": [CAFE_NAME | {"visible_on_map": False, "latest_request_status": "pending"}]
}
PLANNED_AUDIT = {
    "id": AUDIT_ID,
    "request_id": REQUEST_ID,
    "status": "planned",
    "auditor": {"id": ADMIN_ID, "display_name": "Auditeur Exemple"},
    "planned_for": "2026-12-10T10:00:00Z",
    "started_at": None,
    "finished_at": None,
    "confirmed_at": None,
}
AUDIT = PLANNED_AUDIT | {"status": "in_progress", "started_at": "2026-12-10T10:05:00Z"}
ADMIN_REQUEST = {
    "id": REQUEST_ID,
    "establishment": CAFE_NAME,
    "business": {"id": BUSINESS_ID, "display_name": "Café Exemple", "email": "cafe@example.com"},
    "type": "opening",
    "status": "visit_planned",
    "created_at": "2026-12-01T09:10:00Z",
    "updated_at": "2026-12-02T08:00:00Z",
}
ADMIN_REQUEST_DETAILS = ADMIN_REQUEST | {
    "establishment": CAFE_NAME
    | CAFE_PLACE
    | {"position": CAFE_ON_MAP["position"], "visible_on_map": False, "owner_id": BUSINESS_ID},
    "message": "Nous avons installé une rampe cette année.",
    "rejection_reason": None,
    "published_at": None,
    "audit": PLANNED_AUDIT,
}

# Audit
AUDITOR_MESSAGE = {
    "id": AUDITOR_MESSAGE_ID,
    "author": "auditor",
    "text": "Il y a une rampe à l'entrée, elle est large.",
    "language": "fr",
    "created_at": "2026-12-10T10:07:00Z",
}
CHATBOT_MESSAGE = {
    "id": CHATBOT_MESSAGE_ID,
    "author": "chatbot",
    "text": "C'est noté pour la rampe. Les tables sont-elles accessibles en fauteuil ?",
    "language": "fr",
    "created_at": "2026-12-10T10:07:03Z",
}


def evidence(item: dict, number: int, source_message_id: str | None = None) -> dict:
    return item | {
        "id": f"80000000-0000-4000-8000-{number:012}",
        "source_message_id": source_message_id,
        "updated_at": "2026-12-10T10:30:00Z",
    }


RAMP_EVIDENCE = evidence(RAMP, 1, AUDITOR_MESSAGE_ID)
ANIMAL_EVIDENCE = evidence(ANIMALS, 10)
MISSING_CRITERIA = [code for code in CRITERIA if code != "wheelchair_ramps"]
AUDIT_REPLY = {
    "auditor_message": AUDITOR_MESSAGE,
    "chatbot_message": CHATBOT_MESSAGE,
    "recorded_evidence": [RAMP_EVIDENCE],
    "missing_criteria": MISSING_CRITERIA,
    "suggested_questions": ["Est-ce que je peux venir avec mon chien d'assistance ?"],
}
SUGGESTED_SCORES = [
    {
        "area": score["area"],
        "suggested_value": score["value"],
        "confirmed_value": None,
        "reason": score["reason"],
        "criteria": [code for code, item in CRITERIA.items() if score["area"] in ("overall", *item["needs"])],
    }
    for score in REPORT["scores"]
]
AUDIT_DETAILS = AUDIT | {
    "establishment": CAFE_NAME,
    "evidence": [RAMP_EVIDENCE],
    "missing_criteria": MISSING_CRITERIA,
    "scores": [],
}
OWN_VISIT = {
    "id": AUDIT_ID,
    "status": "planned",
    "planned_for": "2026-12-10T10:00:00Z",
    "finished_at": None,
    "request_type": "opening",
    "business_message": "Nous avons installé une rampe cette année.",
    "address": "1 rue de l'Exemple",
    "establishment": CAFE_NAME,
}
CONFIRMED_AUDIT = AUDIT_DETAILS | {
    "status": "confirmed",
    "finished_at": "2026-12-10T11:00:00Z",
    "confirmed_at": "2026-12-12T09:00:00Z",
    "evidence": [RAMP_EVIDENCE] + [evidence(item, number) for number, item in enumerate(FINDINGS[1:], start=2)],
    "missing_criteria": [],
    "scores": [score | {"confirmed_value": score["suggested_value"]} for score in SUGGESTED_SCORES],
}

# User assistant
ASSISTANT_REPLY = {
    "message": {
        "id": "90000000-0000-4000-8000-000000000001",
        "author": "assistant",
        "text": "Café Exemple est calme le matin, mais bruyant à midi. Je vous le montre sur la carte.",
        "language": "fr",
        "created_at": "2026-12-12T10:00:00Z",
    },
    # All five actions, to show their format. A real answer has fewer.
    "actions": [
        {"type": "clear"},
        {"type": "set_filters", "needs": ["sensory"], "criteria": [], "min_score": 6},
        {
            "type": "move_map",
            "label": "Tunis",
            "center": {"longitude": 10.1815, "latitude": 36.8065},
            "zoom": 12,
        },
        {"type": "show_places", "establishment_ids": [CAFE_ID]},
        {"type": "focus_place", "establishment_id": CAFE_ID},
    ],
    "places": [
        {
            "establishment": CAFE_ON_MAP,
            "reasons": ["Score autisme / sensoriel : 6,5 sur 10", "Calme le matin"],
            "barriers": ["Bruyant à midi"],
        }
    ],
    "sources": [
        {
            "type": "review",
            "title": "Café Exemple",
            "text": "Parfait le matin, mais très bruyant à midi.",
            "establishment_id": CAFE_ID,
        }
    ],
}
TRANSCRIPTION = {"text": "Je cherche un café calme à Tunis", "language": "fr"}

# Health
HEALTH = {"status": "ok", "database": "ok", "ai_configured": False}
HEALTH_DOWN = {"status": "error", "database": "unavailable", "ai_configured": False}

CHAT_INSIGHTS = {
    "days": 30, "messages": 42, "conversations": 17, "unanswered": 3,
    "needs": [{"name": "mobility", "count": 21}, {"name": "hearing", "count": 6}],
    "topics": [{"name": "search", "count": 30}, {"name": "practical", "count": 12}],
    "categories": [{"name": "cafe", "count": 14}],
    "cities": [{"name": "Tunis", "count": 11}],
    "languages": [{"name": "fr", "count": 25}, {"name": "aeb-Latn", "count": 17}],
    "per_day": [{"day": "2026-12-12", "count": 42}],
}
CHAT_RECORD = {
    "id": "72000000-0000-4000-8000-000000000001",
    "conversation_id": "73000000-0000-4000-8000-000000000001",
    "question": "Un café accessible en fauteuil à Tunis ?",
    "answer": "Le Café Exemple convient : l'entrée est de plain-pied.",
    "language": "fr", "needs": ["mobility"], "category": "cafe", "city": "Tunis", "topic": "search",
    "created_at": "2026-12-12T14:30:00Z",
}
