from __future__ import annotations

import uuid
from datetime import UTC, date, datetime

from sqlalchemy import (
    JSON,
    BigInteger,
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy import Enum as SAEnum
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


def utcnow() -> datetime:
    return datetime.now(UTC)


def new_uuid() -> str:
    return str(uuid.uuid4())


ALLOWED_STATUS_TRANSITIONS: dict[str, set[str]] = {
    "new": {"reviewing", "declined", "closed"},
    "reviewing": {"quoted", "declined", "closed"},
    "quoted": {"accepted", "declined", "closed"},
    "accepted": {"closed"},
    "declined": {"closed"},
    "closed": set(),
}


class Service(Base):
    __tablename__ = "services"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    slug: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    short_label: Mapped[str] = mapped_column(String(80), nullable=False)
    summary: Mapped[str] = mapped_column(String(280), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    enabled: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class Location(Base):
    __tablename__ = "locations"
    __table_args__ = (UniqueConstraint("city", "region", name="uq_locations_city_region"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    city: Mapped[str] = mapped_column(String(80), nullable=False)
    state: Mapped[str] = mapped_column(String(80), default="", nullable=False)
    region: Mapped[str] = mapped_column(String(80), nullable=False)
    pin_prefix: Mapped[str | None] = mapped_column(String(6), nullable=True)
    serviceable: Mapped[str] = mapped_column(
        SAEnum("confirmed", "on_request", "unavailable", name="serviceability_status", native_enum=True, create_type=False),
        default="on_request",
        nullable=False,
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class StaffRole(Base):
    __tablename__ = "staff_roles"

    auth_user_id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    email: Mapped[str] = mapped_column(String(180), unique=True, nullable=False)
    display_name: Mapped[str] = mapped_column(String(120), default="", nullable=False)
    role: Mapped[str] = mapped_column(
        SAEnum("owner", "coordinator", "viewer", name="staff_role", native_enum=True, create_type=False),
        default="viewer",
        nullable=False,
    )  # owner | coordinator | viewer
    active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class LocalAuthCredential(Base):
    """Offline local-dev password store only. Never used when AUTH_MODE=supabase."""

    __tablename__ = "local_auth_credentials"

    auth_user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("staff_roles.auth_user_id", ondelete="CASCADE"), primary_key=True
    )
    password_hash: Mapped[str] = mapped_column(String(256), nullable=False)


class Enquiry(Base):
    __tablename__ = "enquiries"
    __table_args__ = (
        Index("idx_enquiries_status_created", "status", "created_at"),
        Index("idx_enquiries_assigned_to", "assigned_to"),
        Index("idx_enquiries_service_id", "service_id"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    reference: Mapped[str] = mapped_column(String(32), unique=True, index=True, nullable=False)
    enquiry_type: Mapped[str] = mapped_column(
        SAEnum("move", "contact", name="enquiry_type", native_enum=True, create_type=False),
        default="move",
        nullable=False,
    )  # move | contact
    service_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("services.id", ondelete="SET NULL"), nullable=True)
    size: Mapped[str | None] = mapped_column(String(64), nullable=True)
    origin_text: Mapped[str | None] = mapped_column(String(180), nullable=True)
    destination_text: Mapped[str | None] = mapped_column(String(180), nullable=True)
    move_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    phone: Mapped[str | None] = mapped_column(String(32), nullable=True)
    email: Mapped[str | None] = mapped_column(String(180), nullable=True)
    message: Mapped[str | None] = mapped_column(Text, nullable=True)
    consent_version: Mapped[str] = mapped_column(String(16), default="v1", nullable=False)
    consent_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    status: Mapped[str] = mapped_column(
        SAEnum("new", "reviewing", "quoted", "accepted", "declined", "closed", name="enquiry_status", native_enum=True, create_type=False),
        default="new",
        nullable=False,
    )
    assigned_to: Mapped[str | None] = mapped_column(String(36), ForeignKey("staff_roles.auth_user_id", ondelete="SET NULL"), nullable=True)
    idempotency_key: Mapped[str | None] = mapped_column(String(128), unique=True, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    service: Mapped[Service | None] = relationship("Service")
    assignee: Mapped[StaffRole | None] = relationship("StaffRole", foreign_keys=[assigned_to])
    events: Mapped[list[EnquiryEvent]] = relationship("EnquiryEvent", back_populates="enquiry", cascade="all, delete-orphan")
    quotes: Mapped[list[Quote]] = relationship("Quote", back_populates="enquiry", cascade="all, delete-orphan")
    attachments: Mapped[list[Attachment]] = relationship("Attachment", back_populates="enquiry", cascade="all, delete-orphan")


class EnquiryEvent(Base):
    __tablename__ = "enquiry_events"
    __table_args__ = (Index("idx_enquiry_events_enquiry_created", "enquiry_id", "created_at"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    enquiry_id: Mapped[str] = mapped_column(String(36), ForeignKey("enquiries.id", ondelete="CASCADE"), nullable=False)
    actor_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("staff_roles.auth_user_id", ondelete="SET NULL"), nullable=True)
    event_type: Mapped[str] = mapped_column(String(64), nullable=False)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    event_metadata: Mapped[dict] = mapped_column("metadata", JSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    enquiry: Mapped[Enquiry] = relationship("Enquiry", back_populates="events")


class Quote(Base):
    __tablename__ = "quotes"
    __table_args__ = (
        UniqueConstraint("enquiry_id", "revision", name="uq_quotes_enquiry_revision"),
        CheckConstraint("low_paise >= 0", name="ck_quotes_low_nonneg"),
        CheckConstraint("high_paise >= low_paise", name="ck_quotes_high_ge_low"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    enquiry_id: Mapped[str] = mapped_column(String(36), ForeignKey("enquiries.id", ondelete="CASCADE"), nullable=False)
    revision: Mapped[int] = mapped_column(Integer, nullable=False)
    currency: Mapped[str] = mapped_column(String(3), default="INR", nullable=False)
    low_paise: Mapped[int] = mapped_column(BigInteger, nullable=False)
    high_paise: Mapped[int] = mapped_column(BigInteger, nullable=False)
    line_items: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    assumptions: Mapped[str | None] = mapped_column(Text, nullable=True)
    valid_until: Mapped[date | None] = mapped_column(Date, nullable=True)
    approved_by: Mapped[str] = mapped_column(String(36), ForeignKey("staff_roles.auth_user_id"), nullable=False)
    sent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    enquiry: Mapped[Enquiry] = relationship("Enquiry", back_populates="quotes")


class RateCard(Base):
    __tablename__ = "rate_cards"
    __table_args__ = (UniqueConstraint("service_id", "version", name="uq_rate_cards_service_version"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    service_id: Mapped[str] = mapped_column(String(36), ForeignKey("services.id", ondelete="CASCADE"), nullable=False)
    version: Mapped[str] = mapped_column(String(32), nullable=False)
    effective_from: Mapped[date] = mapped_column(Date, nullable=False)
    effective_to: Mapped[date | None] = mapped_column(Date, nullable=True)
    rules: Mapped[dict] = mapped_column(JSON, nullable=False)
    approved_by: Mapped[str | None] = mapped_column(String(36), ForeignKey("staff_roles.auth_user_id"), nullable=True)
    active: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class Attachment(Base):
    __tablename__ = "attachments"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    enquiry_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("enquiries.id", ondelete="CASCADE"), nullable=True)
    object_key: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    original_filename: Mapped[str] = mapped_column(String(180), nullable=False)
    content_type: Mapped[str] = mapped_column(String(64), nullable=False)
    size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    scan_status: Mapped[str] = mapped_column(
        SAEnum("pending", "clean", "quarantined", name="scan_status", native_enum=True, create_type=False),
        default="pending",
        nullable=False,
    )  # pending | clean | quarantined
    retention_expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    enquiry: Mapped[Enquiry | None] = relationship("Enquiry", back_populates="attachments")


class OutboxEvent(Base):
    __tablename__ = "outbox"
    __table_args__ = (Index("idx_outbox_due", "status", "next_attempt_at"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    event_type: Mapped[str] = mapped_column(String(64), nullable=False)
    entity_id: Mapped[str] = mapped_column(String(36), nullable=False)
    payload: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    dedupe_key: Mapped[str] = mapped_column(String(180), unique=True, nullable=False)
    status: Mapped[str] = mapped_column(
        SAEnum("pending", "processing", "delivered", "failed", name="outbox_status", native_enum=True, create_type=False),
        default="pending",
        nullable=False,
    )  # pending | processing | delivered | failed
    attempt_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    max_attempts: Mapped[int] = mapped_column(Integer, default=5, nullable=False)
    next_attempt_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    locked_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    last_error: Mapped[str | None] = mapped_column(Text, nullable=True)
    delivered_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class Review(Base):
    __tablename__ = "reviews"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    display_name: Mapped[str] = mapped_column(String(80), nullable=False)
    service_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("services.id", ondelete="SET NULL"), nullable=True)
    rating: Mapped[int] = mapped_column(Integer, nullable=False)
    body: Mapped[str] = mapped_column(Text, nullable=False)
    consent_granted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    moderation_status: Mapped[str] = mapped_column(
        SAEnum("pending", "approved", "rejected", name="review_moderation_status", native_enum=True, create_type=False),
        default="pending",
        nullable=False,
    )
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class RateLimitBucket(Base):
    __tablename__ = "rate_limit_buckets"

    bucket_key: Mapped[str] = mapped_column(String(180), primary_key=True)
    window_started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    request_count: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
