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
