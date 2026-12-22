from __future__ import annotations

from datetime import UTC, datetime, timedelta

from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    File,
    Form,
    HTTPException,
    Request,
    UploadFile,
    status,
)
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.config import Settings, get_settings
from app.db import get_db, get_session_factory
from app.models import Attachment, Enquiry, EnquiryEvent, Location, OutboxEvent, Review, Service
from app.pricing import calculate_estimate
from app.rate_limit import enforce_rate_limit
from app.schemas import (
    ContactCreate,
    EnquiryCreate,
    EnquiryCreatedResponse,
    EstimateRequest,
    EstimateResponse,
    LocationOut,
    ReviewOut,
    ServiceOut,
)
from app.security import generate_reference, log_event
from app.storage import (
    build_object_key,
    sanitize_filename,
    store_private_file,
    validate_upload_bytes,
)
from app.turnstile import verify_bot_token
from app.workers.outbox import process_outbox_batch

router = APIRouter(prefix="/api", tags=["public"])


def _dispatch_outbox_now(settings: Settings) -> None:
    """Best-effort immediate delivery after commit; retrying worker handles any failure."""
    with get_session_factory()() as session:
        process_outbox_batch(session, settings, limit=10)


@router.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "ok"}


@router.get("/services", response_model=list[ServiceOut])
def list_public_services(db: Session = Depends(get_db)) -> list[Service]:
    return list(
        db.scalars(select(Service).where(Service.enabled.is_(True)).order_by(Service.sort_order.asc())).all()
    )


@router.get("/services/{slug}", response_model=ServiceOut)
def get_public_service(slug: str, db: Session = Depends(get_db)) -> Service:
    service = db.scalar(select(Service).where(Service.slug == slug, Service.enabled.is_(True)))
    if service is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Service not found")
    return service


@router.get("/locations", response_model=list[LocationOut])
def list_locations(db: Session = Depends(get_db)) -> list[Location]:
    return list(db.scalars(select(Location).order_by(Location.region.asc(), Location.city.asc())).all())


@router.get("/reviews", response_model=list[ReviewOut])
def list_approved_reviews(db: Session = Depends(get_db)) -> list[Review]:
    return list(
        db.scalars(
            select(Review)
            .where(Review.moderation_status == "approved", Review.consent_granted.is_(True))
            .order_by(Review.published_at.desc())
        ).all()
    )


@router.post("/estimate", response_model=EstimateResponse)
def estimate_move(payload: EstimateRequest, db: Session = Depends(get_db)) -> EstimateResponse:
    return calculate_estimate(db, payload)


@router.post("/enquiries", response_model=EnquiryCreatedResponse, status_code=status.HTTP_201_CREATED)
async def create_enquiry(
    payload: EnquiryCreate,
    request: Request,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> EnquiryCreatedResponse:
    request_id = getattr(request.state, "request_id", "")
    enforce_rate_limit(
        db,
        request,
        scope="enquiry",
        limit=settings.rate_limit_enquiry_per_window,
        window_seconds=settings.rate_limit_window_seconds,
    )
    await verify_bot_token(payload.bot_token, request, settings)

    if payload.idempotency_key:
        existing = db.scalar(select(Enquiry).where(Enquiry.idempotency_key == payload.idempotency_key))
        if existing is not None:
            return EnquiryCreatedResponse(
                reference=existing.reference,
                status=existing.status,
                deduplicated=True,
                request_id=request_id,
            )

    service = db.scalar(select(Service).where(Service.slug == payload.service_slug, Service.enabled.is_(True)))
    if service is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Selected service is currently unavailable for online enquiry.",
        )

    reference = generate_reference()
    enquiry = Enquiry(
        reference=reference,
        enquiry_type="move",
        service_id=service.id,
        size=payload.size,
        origin_text=payload.origin_text,
        destination_text=payload.destination_text,
        move_date=payload.move_date,
        name=payload.name,
        phone=payload.phone,
        email=str(payload.email) if payload.email else None,
        message=payload.message,
        consent_version=payload.consent_version,
        idempotency_key=payload.idempotency_key,
        status="new",
    )
    db.add(enquiry)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        if payload.idempotency_key:
            existing = db.scalar(select(Enquiry).where(Enquiry.idempotency_key == payload.idempotency_key))
            if existing is not None:
                return EnquiryCreatedResponse(
                    reference=existing.reference,
                    status=existing.status,
                    deduplicated=True,
                    request_id=request_id,
                )
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Could not create enquiry; please retry.")

    if payload.attachment_ids:
        attachments = list(
            db.scalars(
                select(Attachment).where(
                    Attachment.id.in_(payload.attachment_ids),
                    Attachment.enquiry_id.is_(None),
                )
            ).all()
        )
        for att in attachments:
            att.enquiry_id = enquiry.id

    db.add(
        EnquiryEvent(
            enquiry_id=enquiry.id,
            event_type="enquiry.created",
            event_metadata={"enquiry_type": "move", "service_slug": service.slug, "reference": enquiry.reference},
        )
    )
    db.add(
        OutboxEvent(
            event_type="enquiry.created",
            entity_id=str(enquiry.id),
            payload={"enquiry_id": str(enquiry.id), "reference": enquiry.reference, "enquiry_type": "move"},
            dedupe_key=f"enquiry.created:{enquiry.id}",
            max_attempts=settings.outbox_max_attempts,
        )
    )
    db.commit()
    if settings.outbox_instant_dispatch:
        background_tasks.add_task(_dispatch_outbox_now, settings)

    log_event("info", "enquiry.created", request_id=request_id, enquiry_type="move", reference=enquiry.reference)
    return EnquiryCreatedResponse(
        reference=enquiry.reference,
        status=enquiry.status,
        deduplicated=False,
        request_id=request_id,
    )


@router.post("/contact", response_model=EnquiryCreatedResponse, status_code=status.HTTP_201_CREATED)
async def create_contact_message(
    payload: ContactCreate,
    request: Request,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> EnquiryCreatedResponse:
    request_id = getattr(request.state, "request_id", "")
    enforce_rate_limit(
        db,
        request,
        scope="contact",
        limit=settings.rate_limit_enquiry_per_window,
        window_seconds=settings.rate_limit_window_seconds,
    )
    await verify_bot_token(payload.bot_token, request, settings)

    if payload.idempotency_key:
        existing = db.scalar(select(Enquiry).where(Enquiry.idempotency_key == payload.idempotency_key))
        if existing is not None:
            return EnquiryCreatedResponse(
                reference=existing.reference,
                status=existing.status,
                deduplicated=True,
                request_id=request_id,
            )

    reference = generate_reference()
    enquiry = Enquiry(
        reference=reference,
        enquiry_type="contact",
        name=payload.name,
        email=str(payload.email),
        phone=payload.phone,
        message=payload.message,
        consent_version=payload.consent_version,
        idempotency_key=payload.idempotency_key,
        status="new",
    )
    db.add(enquiry)
    db.flush()

    db.add(
        EnquiryEvent(
            enquiry_id=enquiry.id,
            event_type="enquiry.created",
            event_metadata={"enquiry_type": "contact", "reference": enquiry.reference},
        )
    )
    db.add(
        OutboxEvent(
            event_type="enquiry.created",
            entity_id=str(enquiry.id),
            payload={"enquiry_id": str(enquiry.id), "reference": enquiry.reference, "enquiry_type": "contact"},
            dedupe_key=f"enquiry.created:{enquiry.id}",
            max_attempts=settings.outbox_max_attempts,
        )
    )
    db.commit()
    if settings.outbox_instant_dispatch:
        background_tasks.add_task(_dispatch_outbox_now, settings)

    log_event("info", "enquiry.created", request_id=request_id, enquiry_type="contact", reference=enquiry.reference)
    return EnquiryCreatedResponse(
        reference=enquiry.reference,
        status=enquiry.status,
        deduplicated=False,
        request_id=request_id,
    )


@router.post("/uploads", status_code=status.HTTP_201_CREATED)
async def upload_enquiry_photo(
    request: Request,
    file: UploadFile = File(...),
    bot_token: str | None = Form(default=None),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> dict[str, object]:
    enforce_rate_limit(
        db,
        request,
        scope="upload",
        limit=settings.rate_limit_upload_per_window,
        window_seconds=settings.rate_limit_window_seconds,
    )
    await verify_bot_token(bot_token, request, settings)

    content_type = (file.content_type or "").lower()
    raw = await file.read(settings.max_upload_bytes + 1)
    ext = validate_upload_bytes(content_type, raw, settings.max_upload_bytes)
    object_key = build_object_key(ext)
    await store_private_file(object_key, content_type, raw, settings)

    attachment = Attachment(
        object_key=object_key,
        original_filename=sanitize_filename(file.filename or f"photo{ext}"),
        content_type=content_type,
        size_bytes=len(raw),
        scan_status="pending",
        retention_expires_at=datetime.now(UTC) + timedelta(days=settings.retention_days),
    )
    db.add(attachment)
    db.commit()

    return {
        "attachment_id": str(attachment.id),
        "original_filename": attachment.original_filename,
        "size_bytes": attachment.size_bytes,
        "scan_status": attachment.scan_status,
    }
