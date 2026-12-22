from __future__ import annotations

from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from fastapi.responses import FileResponse
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.config import Settings, get_settings
from app.db import get_db
from app.models import (
    ALLOWED_STATUS_TRANSITIONS,
    Attachment,
    Enquiry,
    EnquiryEvent,
    LocalAuthCredential,
    OutboxEvent,
    Quote,
    Service,
    StaffRole,
)
from app.schemas import (
    AttachmentOut,
    EnquiryDetailOut,
    EnquiryEventOut,
    EnquiryPatchRequest,
    EnquirySummaryOut,
    LoginRequest,
    OutboxItemOut,
    OutboxRunResponse,
    PaginatedEnquiriesOut,
    QuoteCreateRequest,
    QuoteOut,
    ServiceOut,
    ServiceToggleRequest,
    StaffOut,
    StaffUpdateRequest,
)
from app.security import (
    AuthenticatedStaff,
    get_current_staff,
    issue_local_token,
    log_event,
    require_role,
    verify_password,
)
from app.storage import create_signed_download_url, read_local_private_file
from app.workers.outbox import process_outbox_batch

auth_router = APIRouter(prefix="/api/auth", tags=["auth"])
admin_router = APIRouter(prefix="/api/admin", tags=["admin"])


def _serialize_summary(enquiry: Enquiry) -> EnquirySummaryOut:
    return EnquirySummaryOut(
        id=enquiry.id,
        reference=enquiry.reference,
        enquiry_type=enquiry.enquiry_type,
        service_slug=enquiry.service.slug if enquiry.service else None,
        service_name=enquiry.service.name if enquiry.service else None,
        size=enquiry.size,
        origin_text=enquiry.origin_text,
        destination_text=enquiry.destination_text,
        move_date=enquiry.move_date,
        name=enquiry.name,
        phone=enquiry.phone,
        email=enquiry.email,
        status=enquiry.status,
        assigned_to=enquiry.assigned_to,
        assigned_name=enquiry.assignee.display_name if enquiry.assignee else None,
        created_at=enquiry.created_at,
        updated_at=enquiry.updated_at,
    )


@auth_router.post("/login")
def login(
    payload: LoginRequest,
    response: Response,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> dict[str, object]:
    if settings.auth_mode != "local":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Use Supabase Auth sign-in in this environment.",
        )

    staff = db.scalar(select(StaffRole).where(StaffRole.email == str(payload.email).lower()))
    cred = db.get(LocalAuthCredential, staff.auth_user_id) if staff is not None else None
    if staff is None or not staff.active or cred is None or not verify_password(payload.password, cred.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")

    token = issue_local_token(staff, settings)
    response.set_cookie(
        key=settings.session_cookie_name,
        value=token,
        httponly=True,
        secure=settings.is_production,
        samesite="lax",
        max_age=settings.session_ttl_seconds,
        path="/",
    )
    return {
        "staff": StaffOut.model_validate(staff).model_dump(),
        "access_token": token,
    }


@auth_router.post("/logout")
def logout(response: Response, settings: Settings = Depends(get_settings)) -> dict[str, str]:
    response.delete_cookie(key=settings.session_cookie_name, path="/")
    return {"status": "signed_out"}


@auth_router.get("/me", response_model=StaffOut)
def me(staff: AuthenticatedStaff = Depends(get_current_staff), db: Session = Depends(get_db)) -> StaffRole:
    record = db.get(StaffRole, staff.auth_user_id)
    if record is None:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Staff record not found")
    return record


@admin_router.get("/enquiries", response_model=PaginatedEnquiriesOut)
def list_enquiries(
    status_filter: str | None = Query(default=None, alias="status"),
    enquiry_type: str | None = Query(default=None),
    service_slug: str | None = Query(default=None),
    assigned_to: str | None = Query(default=None),
    q: str | None = Query(default=None, max_length=120),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    _staff: AuthenticatedStaff = Depends(require_role("viewer")),
    db: Session = Depends(get_db),
) -> PaginatedEnquiriesOut:
    filters = []
    if status_filter:
        filters.append(Enquiry.status == status_filter)
    if enquiry_type:
        filters.append(Enquiry.enquiry_type == enquiry_type)
    if assigned_to:
        filters.append(Enquiry.assigned_to == assigned_to)
    if service_slug:
        service = db.scalar(select(Service).where(Service.slug == service_slug))
        if service is None:
            return PaginatedEnquiriesOut(items=[], total=0, page=page, page_size=page_size)
        filters.append(Enquiry.service_id == service.id)
    if q:
        pattern = f"%{q.strip()}%"
        filters.append(
            or_(
                Enquiry.reference.ilike(pattern),
                Enquiry.name.ilike(pattern),
                Enquiry.origin_text.ilike(pattern),
                Enquiry.destination_text.ilike(pattern),
            )
        )

    total = db.scalar(select(func.count(Enquiry.id)).where(*filters)) or 0
    rows = list(
        db.scalars(
            select(Enquiry)
            .options(joinedload(Enquiry.service), joinedload(Enquiry.assignee))
            .where(*filters)
            .order_by(Enquiry.created_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        ).all()
    )
    return PaginatedEnquiriesOut(
        items=[_serialize_summary(r) for r in rows],
        total=int(total),
        page=page,
        page_size=page_size,
    )


@admin_router.get("/enquiries/{enquiry_id}", response_model=EnquiryDetailOut)
async def get_enquiry_detail(
    enquiry_id: str,
    _staff: AuthenticatedStaff = Depends(require_role("viewer")),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> EnquiryDetailOut:
    enquiry = db.scalar(
        select(Enquiry)
        .options(
            joinedload(Enquiry.service),
            joinedload(Enquiry.assignee),
            joinedload(Enquiry.events),
            joinedload(Enquiry.quotes),
            joinedload(Enquiry.attachments),
        )
        .where(Enquiry.id == enquiry_id)
    )
    if enquiry is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Enquiry not found")

    attachments_out: list[AttachmentOut] = []
    for att in sorted(enquiry.attachments, key=lambda a: a.created_at, reverse=True):
        download_url: str | None = None
        if att.scan_status == "clean":
            if settings.storage_mode == "supabase":
                download_url = await create_signed_download_url(att.object_key, settings)
            else:
                download_url = f"/api/admin/attachments/{att.id}/file"
        attachments_out.append(
            AttachmentOut(
                id=str(att.id),
                original_filename=att.original_filename,
                content_type=att.content_type,
                size_bytes=att.size_bytes,
                scan_status=att.scan_status,
                retention_expires_at=att.retention_expires_at,
                created_at=att.created_at,
                download_url=download_url,
            )
        )

    base = _serialize_summary(enquiry).model_dump()
    return EnquiryDetailOut(
        **base,
        message=enquiry.message,
        consent_version=enquiry.consent_version,
        consent_at=enquiry.consent_at,
        events=[EnquiryEventOut.model_validate(e) for e in sorted(enquiry.events, key=lambda e: e.created_at, reverse=True)],
        quotes=[QuoteOut.model_validate(qt) for qt in sorted(enquiry.quotes, key=lambda qt: qt.revision, reverse=True)],
        attachments=attachments_out,
    )


@admin_router.patch("/enquiries/{enquiry_id}", response_model=EnquirySummaryOut)
def update_enquiry(
    enquiry_id: str,
    payload: EnquiryPatchRequest,
    request: Request,
    staff: AuthenticatedStaff = Depends(require_role("coordinator")),
    db: Session = Depends(get_db),
) -> EnquirySummaryOut:
    enquiry = db.scalar(
        select(Enquiry)
        .options(joinedload(Enquiry.service), joinedload(Enquiry.assignee))
        .where(Enquiry.id == enquiry_id)
    )
    if enquiry is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Enquiry not found")

    changes: dict[str, object] = {}

    if payload.status is not None and payload.status != enquiry.status:
        allowed = ALLOWED_STATUS_TRANSITIONS.get(enquiry.status, set())
        if payload.status not in allowed:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot move enquiry from '{enquiry.status}' to '{payload.status}'.",
            )
        changes["status_from"] = enquiry.status
        changes["status_to"] = payload.status
        enquiry.status = payload.status

    if payload.assigned_to is not None:
        if payload.assigned_to == "":
            enquiry.assigned_to = None
            changes["assigned_to"] = None
        else:
            assignee = db.get(StaffRole, payload.assigned_to)
            if assignee is None or not assignee.active:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Assignee must be an active staff user.")
            enquiry.assigned_to = assignee.auth_user_id
            changes["assigned_to"] = assignee.auth_user_id

    if changes or payload.note:
        event_type = "enquiry.updated" if changes else "enquiry.note"
        db.add(
            EnquiryEvent(
                enquiry_id=enquiry.id,
                actor_id=staff.auth_user_id,
                event_type=event_type,
                note=payload.note,
                event_metadata=changes,
            )
        )
        db.commit()
        db.refresh(enquiry)
        log_event(
            "info",
            "enquiry.updated",
            request_id=getattr(request.state, "request_id", None),
            enquiry_id=enquiry.id,
            actor_role=staff.role,
            changes=list(changes.keys()),
        )

    return _serialize_summary(enquiry)


@admin_router.post("/enquiries/{enquiry_id}/quotes", response_model=QuoteOut, status_code=status.HTTP_201_CREATED)
def create_quote_revision(
    enquiry_id: str,
    payload: QuoteCreateRequest,
    staff: AuthenticatedStaff = Depends(require_role("coordinator")),
    db: Session = Depends(get_db),
) -> Quote:
    enquiry = db.get(Enquiry, enquiry_id)
    if enquiry is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Enquiry not found")

    latest_rev = db.scalar(select(func.max(Quote.revision)).where(Quote.enquiry_id == enquiry_id)) or 0
    quote = Quote(
        enquiry_id=enquiry_id,
        revision=int(latest_rev) + 1,
        currency="INR",
        low_paise=payload.low_paise,
        high_paise=payload.high_paise,
        line_items=[item.model_dump() for item in payload.line_items],
        assumptions=payload.assumptions,
        valid_until=payload.valid_until,
        approved_by=staff.auth_user_id,
    )
    db.add(quote)
    db.flush()
    db.add(
        EnquiryEvent(
            enquiry_id=enquiry_id,
            actor_id=staff.auth_user_id,
            event_type="quote.created",
            event_metadata={"revision": quote.revision, "quote_id": quote.id},
        )
    )
    db.commit()
    db.refresh(quote)
    return quote


@admin_router.post("/quotes/{quote_id}/send")
def send_quote(
    quote_id: str,
    staff: AuthenticatedStaff = Depends(require_role("coordinator")),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> dict[str, object]:
    quote = db.get(Quote, quote_id)
    if quote is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quote not found")

    enquiry = db.get(Enquiry, quote.enquiry_id)
    if enquiry is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Enquiry not found")
    if not enquiry.email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot send quote by email because this enquiry has no email address.",
        )

    dedupe_key = f"quote.sent:{quote.id}"
    existing_event = db.scalar(select(OutboxEvent).where(OutboxEvent.dedupe_key == dedupe_key))
    if existing_event is not None:
        return {"status": "already_queued", "quote_id": quote.id, "outbox_status": existing_event.status}

    now = datetime.now(UTC)
    quote.sent_at = now
    if enquiry.status == "new":
        enquiry.status = "reviewing"
    if enquiry.status == "reviewing":
        enquiry.status = "quoted"

    db.add(
        OutboxEvent(
            event_type="quote.sent",
            entity_id=str(quote.id),
            payload={"quote_id": str(quote.id), "enquiry_id": str(enquiry.id), "revision": quote.revision},
            dedupe_key=dedupe_key,
            max_attempts=settings.outbox_max_attempts,
        )
    )
    db.add(
        EnquiryEvent(
            enquiry_id=enquiry.id,
            actor_id=staff.auth_user_id,
            event_type="quote.send_queued",
            event_metadata={"revision": quote.revision, "quote_id": str(quote.id)},
        )
    )
    db.commit()
    return {"status": "queued", "quote_id": str(quote.id), "sent_at": now.isoformat()}


@admin_router.get("/attachments/{attachment_id}/file")
def download_local_attachment(
    attachment_id: str,
    _staff: AuthenticatedStaff = Depends(require_role("viewer")),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> FileResponse:
    if settings.storage_mode != "local":
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Use signed URL for cloud attachments.")
    att = db.get(Attachment, attachment_id)
    if att is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attachment not found")
    if att.scan_status != "clean":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Attachment pending security scan.")
    path = read_local_private_file(att.object_key, settings)
    return FileResponse(path=path, media_type=att.content_type, filename=att.original_filename)


@admin_router.get("/outbox", response_model=list[OutboxItemOut])
def list_outbox_events(
    status_filter: str | None = Query(default=None, alias="status"),
    _staff: AuthenticatedStaff = Depends(require_role("coordinator")),
    db: Session = Depends(get_db),
) -> list[OutboxEvent]:
    stmt = select(OutboxEvent).order_by(OutboxEvent.created_at.desc()).limit(100)
    if status_filter:
        stmt = stmt.where(OutboxEvent.status == status_filter)
    return list(db.scalars(stmt).all())


@admin_router.post("/outbox/run", response_model=OutboxRunResponse)
def run_outbox_manual(
    _staff: AuthenticatedStaff = Depends(require_role("owner")),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> OutboxRunResponse:
    return process_outbox_batch(db, settings, limit=25)


@admin_router.get("/staff", response_model=list[StaffOut])
def list_staff(
    _staff: AuthenticatedStaff = Depends(require_role("viewer")),
    db: Session = Depends(get_db),
) -> list[StaffRole]:
    return list(db.scalars(select(StaffRole).order_by(StaffRole.display_name.asc())).all())


@admin_router.patch("/staff/{auth_user_id}", response_model=StaffOut)
def update_staff(
    auth_user_id: str,
    payload: StaffUpdateRequest,
    _owner: AuthenticatedStaff = Depends(require_role("owner")),
    db: Session = Depends(get_db),
) -> StaffRole:
    record = db.get(StaffRole, auth_user_id)
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Staff user not found")
    if payload.role is not None:
        record.role = payload.role
    if payload.active is not None:
        record.active = payload.active
    if payload.display_name is not None:
        record.display_name = payload.display_name
    db.commit()
    db.refresh(record)
    return record


@admin_router.get("/services", response_model=list[ServiceOut])
def list_all_services(
    _staff: AuthenticatedStaff = Depends(require_role("owner")),
    db: Session = Depends(get_db),
) -> list[Service]:
    return list(db.scalars(select(Service).order_by(Service.sort_order.asc())).all())


@admin_router.patch("/services/{service_id}", response_model=ServiceOut)
def toggle_service(
    service_id: str,
    payload: ServiceToggleRequest,
    _owner: AuthenticatedStaff = Depends(require_role("owner")),
    db: Session = Depends(get_db),
) -> Service:
    service = db.get(Service, service_id)
    if service is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Service not found")
    service.enabled = payload.enabled
    db.commit()
    db.refresh(service)
    return service
