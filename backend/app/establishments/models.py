import uuid

from geoalchemy2 import Geography, WKBElement
from sqlalchemy import ForeignKey, String, Text, false
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base, Timestamps, UuidKey


class Establishment(Timestamps, Base):
    __tablename__ = "establishments"

    id: Mapped[UuidKey]
    owner_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("accounts.id"), index=True)
    name: Mapped[str] = mapped_column(String(200))
    # Free text for now: the list of categories is open (Q-12).
    category: Mapped[str] = mapped_column(String(50), index=True)
    description: Mapped[str | None] = mapped_column(Text)
    address: Mapped[str] = mapped_column(String(300))
    city: Mapped[str] = mapped_column(String(100))
    phone: Mapped[str | None] = mapped_column(String(30))
    # Longitude and latitude. Distances are in metres.
    position: Mapped[WKBElement] = mapped_column(Geography("POINT", srid=4326, spatial_index=True))
    # Turned on only when the first scores are confirmed (D-08).
    visible_on_map: Mapped[bool] = mapped_column(server_default=false())
    is_sample: Mapped[bool] = mapped_column(server_default=false())
