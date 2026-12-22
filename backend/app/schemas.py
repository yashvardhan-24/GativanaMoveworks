from __future__ import annotations

import re
import uuid
from datetime import date, datetime
from typing import Annotated, Any, Literal

from pydantic import (
    BaseModel,
    BeforeValidator,
    ConfigDict,
    EmailStr,
    Field,
    field_validator,
    model_validator,
)


def _coerce_uuid_str(value: Any) -> Any:
    return str(value) if isinstance(value, uuid.UUID) else value


UUIDStr = Annotated[str, BeforeValidator(_coerce_uuid_str)]

PHONE_RE = re.compile(r"^[0-9+\-\s()]{7,20}$")
ALLOWED_ENQUIRY_STATUSES = ("new", "reviewing", "quoted", "accepted", "declined", "closed")
ALLOWED_ROLES = ("owner", "coordinator", "viewer")


class StrictModel(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")


class ServiceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUIDStr
    slug: str
    name: str
    short_label: str
    summary: str
    description: str
    enabled: bool
    sort_order: int


class LocationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUIDStr
    city: str
    state: str
    region: str
    serviceable: str


class ReviewOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUIDStr
    display_name: str
    rating: int
    body: str
    published_at: datetime | None


class EnquiryCreate(StrictModel):
    service_slug: str = Field(min_length=2, max_length=64)
    size: str | None = Field(default=None, max_length=64)
    origin_text: str = Field(min_length=2, max_length=180)
    destination_text: str = Field(min_length=2, max_length=180)
    move_date: date | None = None
    name: str = Field(min_length=2, max_length=120)
    phone: str = Field(min_length=7, max_length=20)
    email: EmailStr | None = None
    message: str | None = Field(default=None, max_length=1200)
    consent_accepted: bool
    consent_version: str = Field(default="v1", max_length=16)
    idempotency_key: str | None = Field(default=None, min_length=8, max_length=128)
    attachment_ids: list[str] = Field(default_factory=list, max_length=5)
    bot_token: str | None = Field(default=None, max_length=2048)

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value: str) -> str:
        digits = re.sub(r"\D", "", value)
        if not PHONE_RE.match(value) or len(digits) < 10 or len(digits) > 15:
            raise ValueError("Enter a valid phone number with 10 to 15 digits.")
        return value

    @field_validator("consent_accepted")
    @classmethod
    def require_consent(cls, value: bool) -> bool:
        if not value:
            raise ValueError("Please acknowledge the data use notice to submit your enquiry.")
        return value


class ContactCreate(StrictModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    phone: str | None = Field(default=None, max_length=20)
    message: str = Field(min_length=10, max_length=2000)
    consent_accepted: bool
    consent_version: str = Field(default="v1", max_length=16)
    idempotency_key: str | None = Field(default=None, min_length=8, max_length=128)
    bot_token: str | None = Field(default=None, max_length=2048)

    @field_validator("phone")
    @classmethod
    def validate_optional_phone(cls, value: str | None) -> str | None:
        if not value:
            return None
        digits = re.sub(r"\D", "", value)
        if not PHONE_RE.match(value) or len(digits) < 10 or len(digits) > 15:
            raise ValueError("Enter a valid phone number or leave it blank.")
        return value

    @field_validator("consent_accepted")
    @classmethod
    def require_consent(cls, value: bool) -> bool:
        if not value:
            raise ValueError("Please acknowledge the data use notice to send a message.")
        return value


class EnquiryCreatedResponse(BaseModel):
    reference: str
    status: str
    deduplicated: bool
    request_id: str


class EstimateRequest(StrictModel):
    service_slug: str = Field(min_length=2, max_length=64)
    origin_text: str = Field(min_length=2, max_length=180)
    destination_text: str = Field(min_length=2, max_length=180)
    distance_km: float | None = Field(default=None, gt=0, le=5000)
    size: str | None = Field(default=None, max_length=64)
    storage_months: int | None = Field(default=None, ge=1, le=36)


class EstimateResponse(BaseModel):
    status: Literal["estimated", "manual_quote_required"]
    message: str
    currency: str = "INR"
    low_paise: int | None = None
    high_paise: int | None = None
    rate_card_version: str | None = None
    assumptions: list[str] = Field(default_factory=list)


class LoginRequest(StrictModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=256)


class StaffOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    auth_user_id: UUIDStr
    email: str
    display_name: str
    role: str
    active: bool


class StaffUpdateRequest(StrictModel):
    role: Literal["owner", "coordinator", "viewer"] | None = None
    active: bool | None = None
    display_name: str | None = Field(default=None, min_length=1, max_length=120)


class ServiceToggleRequest(StrictModel):
    enabled: bool


class EnquiryPatchRequest(StrictModel):
    status: Literal["new", "reviewing", "quoted", "accepted", "declined", "closed"] | None = None
    assigned_to: str | None = Field(default=None, max_length=36)
    note: str | None = Field(default=None, max_length=2000)


class QuoteLineItem(StrictModel):
    label: str = Field(min_length=1, max_length=120)
    amount_paise: int = Field(ge=0, le=1_000_000_000)


class QuoteCreateRequest(StrictModel):
    low_paise: int = Field(ge=0, le=1_000_000_000)
    high_paise: int = Field(ge=0, le=1_000_000_000)
    line_items: list[QuoteLineItem] = Field(default_factory=list, max_length=20)
    assumptions: str | None = Field(default=None, max_length=1500)
    valid_until: date | None = None

    @model_validator(mode="after")
    def validate_range(self) -> QuoteCreateRequest:
        if self.high_paise < self.low_paise:
            raise ValueError("high_paise must be greater than or equal to low_paise.")
        return self


class QuoteOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUIDStr
    enquiry_id: UUIDStr
    revision: int
    currency: str
    low_paise: int
    high_paise: int
    line_items: list[dict[str, Any]]
    assumptions: str | None
    valid_until: date | None
    approved_by: UUIDStr
    sent_at: datetime | None
    created_at: datetime


class EnquiryEventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUIDStr
    actor_id: UUIDStr | None
    event_type: str
    note: str | None
    event_metadata: dict[str, Any]
    created_at: datetime


class AttachmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUIDStr
    original_filename: str
    content_type: str
    size_bytes: int
    scan_status: str
    retention_expires_at: datetime
    created_at: datetime
    download_url: str | None = None


class EnquirySummaryOut(BaseModel):
    id: UUIDStr
    reference: str
    enquiry_type: str
    service_slug: str | None
    service_name: str | None
    size: str | None
    origin_text: str | None
    destination_text: str | None
    move_date: date | None
    name: str
    phone: str | None
    email: str | None
    status: str
    assigned_to: UUIDStr | None
    assigned_name: str | None
    created_at: datetime
    updated_at: datetime


class EnquiryDetailOut(EnquirySummaryOut):
    message: str | None
    consent_version: str
    consent_at: datetime
    events: list[EnquiryEventOut]
    quotes: list[QuoteOut]
    attachments: list[AttachmentOut]


class PaginatedEnquiriesOut(BaseModel):
    items: list[EnquirySummaryOut]
    total: int
    page: int
    page_size: int


class OutboxItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUIDStr
    event_type: str
    entity_id: UUIDStr
    status: str
    attempt_count: int
    max_attempts: int
    next_attempt_at: datetime
    last_error: str | None
    delivered_at: datetime | None
    created_at: datetime


class OutboxRunRequest(StrictModel):
    limit: int = Field(default=25, ge=1, le=100)


class OutboxRunResponse(BaseModel):
    claimed: int
    delivered: int
    retried: int
    failed: int
