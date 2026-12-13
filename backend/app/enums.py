"""Values shared by the database and the API."""

from enum import StrEnum


class Language(StrEnum):
    FRENCH = "fr"
    ARABIC = "ar"
    ENGLISH = "en"
    DERJA_ARABIC_SCRIPT = "aeb-Arab"
    DERJA_LATIN_SCRIPT = "aeb-Latn"


class Role(StrEnum):
    USER = "user"
    BUSINESS = "business"
    ASSOCIATION = "association"
    ADMIN = "admin"


class RequestType(StrEnum):
    OPENING = "opening"
    UPDATE = "update"


class RequestStatus(StrEnum):
    PENDING = "pending"
    VISIT_PLANNED = "visit_planned"
    VISITED = "visited"
    PUBLISHED = "published"
    REJECTED = "rejected"


# A request that is not finished: the business waits for the result (D-30).
OPEN_STATUSES = (RequestStatus.PENDING, RequestStatus.VISIT_PLANNED, RequestStatus.VISITED)


class BusinessRequestStatus(StrEnum):
    """What a business sees. A request stays "pending" until it is published or rejected (D-30).

    Any other change would warn the business that an undercover visit is coming.
    """

    PENDING = "pending"
    PUBLISHED = "published"
    REJECTED = "rejected"


BUSINESS_STATUS = {
    RequestStatus.PENDING: BusinessRequestStatus.PENDING,
    RequestStatus.VISIT_PLANNED: BusinessRequestStatus.PENDING,
    RequestStatus.VISITED: BusinessRequestStatus.PENDING,
    RequestStatus.PUBLISHED: BusinessRequestStatus.PUBLISHED,
    RequestStatus.REJECTED: BusinessRequestStatus.REJECTED,
}


class AuditStatus(StrEnum):
    PLANNED = "planned"
    IN_PROGRESS = "in_progress"
    AWAITING_CONFIRMATION = "awaiting_confirmation"
    CONFIRMED = "confirmed"


class AuditMessageAuthor(StrEnum):
    AUDITOR = "auditor"
    CHATBOT = "chatbot"


class NeedCode(StrEnum):
    MOBILITY = "mobility"
    SENSORY = "sensory"
    VISION = "vision"
    HEARING = "hearing"


class CriterionCode(StrEnum):
    WHEELCHAIR_RAMPS = "wheelchair_ramps"
    TABLE_HEIGHT = "table_height"
    SPACING = "spacing"
    TOILET_PASSAGE = "toilet_passage"
    SIGN_LANGUAGE = "sign_language"
    WRITTEN_COMMUNICATION = "written_communication"
    VISUAL_ALERTS = "visual_alerts"
    BRAILLE_MENU = "braille_menu"
    AMBIANCE = "ambiance"
    ANIMAL_FRIENDLY = "animal_friendly"


class ResultCode(StrEnum):
    MET = "met"
    PARTLY_MET = "partly_met"
    NOT_MET = "not_met"
    NOT_APPLICABLE = "not_applicable"


class ChunkSource(StrEnum):
    REPORT = "report"
    REVIEW = "review"
    GUIDANCE = "guidance"


class ReviewStatus(StrEnum):
    VISIBLE = "visible"
    HIDDEN = "hidden"


class ReviewFilter(StrEnum):
    REPORTED = "reported"
    HIDDEN = "hidden"
    ALL = "all"


class VisitorNeed(StrEnum):
    """The needs that a visitor can speak about in a review."""

    MOBILITY = "mobility"
    VISION = "vision"
    HEARING = "hearing"


class AccessAnswer(StrEnum):
    YES = "yes"
    PARTLY = "partly"
    NO = "no"


class ChatTopic(StrEnum):
    """What a message to the assistant is about (app/insights)."""

    SEARCH = "search"
    COMPARE = "compare"
    PRACTICAL = "practical"
    REVIEW = "review"
    APP = "app"
    GREETING = "greeting"
    OTHER = "other"


class IssueCode(StrEnum):
    """What reviews complain about (app/monitoring). The last five are incidents: one review is enough."""

    ENTRANCE = "entrance"
    CIRCULATION = "circulation"
    TOILETS = "toilets"
    EQUIPMENT = "equipment"
    COMMUNICATION = "communication"
    INFORMATION = "information"
    STAFF = "staff"
    INJURY = "injury"
    REFUSED_ENTRY = "refused_entry"
    TRAPPED = "trapped"
    DISCRIMINATION = "discrimination"
    UNSAFE = "unsafe"


class AlertKind(StrEnum):
    INCIDENT = "incident"
    RECURRING_ISSUE = "recurring_issue"
    RATING_DROP = "rating_drop"


class AlertPriority(StrEnum):
    CRITICAL = "critical"
    HIGH = "high"
    MEDIUM = "medium"


class AlertStatus(StrEnum):
    NEW = "new"
    INVESTIGATING = "investigating"
    BUSINESS_CONTACTED = "business_contacted"
    VISIT_REQUESTED = "visit_requested"
    RESOLVED = "resolved"
    DISMISSED = "dismissed"


CLOSED_ALERTS = (AlertStatus.RESOLVED, AlertStatus.DISMISSED)


class AlertFilter(StrEnum):
    ACTIVE = "active"
    CLOSED = "closed"
    ALL = "all"
