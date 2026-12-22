from __future__ import annotations

import argparse
import time
from datetime import UTC, datetime, timedelta

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.config import Settings, get_settings
from app.db import get_session_factory
from app.models import Enquiry, OutboxEvent, Quote
from app.notifications import EmailDeliveryError, EmailMessagePayload, send_email
from app.schemas import OutboxRunResponse
from app.security import log_event


def _format_inr(paise: int) -> str:
    return f"INR {paise / 100:,.2f}"


def _build_emails_for_event(db: Session, event: OutboxEvent, settings: Settings) -> list[EmailMessagePayload]:
    messages: list[EmailMessagePayload] = []

    if event.event_type == "enquiry.created":
        enquiry = db.get(Enquiry, event.entity_id)
        if enquiry is None:
            return messages
        messages.append(
            EmailMessagePayload(
                to=settings.staff_alert_email,
                subject=f"[Gativana] New {enquiry.enquiry_type} enquiry {enquiry.reference}",
                text_body=(
                    f"Reference: {enquiry.reference}\n"
                    f"Type: {enquiry.enquiry_type}\n"
                    f"Name: {enquiry.name}\n"
                    f"Route: {enquiry.origin_text or '-'} -> {enquiry.destination_text or '-'}\n"
                    "Sign in to the staff admin portal to review details and assign an owner."
                ),
            )
        )
        if enquiry.email:
            messages.append(
                EmailMessagePayload(
                    to=enquiry.email,
                    subject=f"We received your enquiry ({enquiry.reference})",
                    text_body=(
                        f"Hello {enquiry.name},\n\n"
                        f"Thank you for contacting Gativana MoveWorks. Your reference number is {enquiry.reference}.\n"
                        "This acknowledgement does not confirm a booking or final price. "
                        "Our team will review your request and follow up."
                    ),
                )
            )
        return messages

    if event.event_type == "quote.sent":
        quote = db.get(Quote, event.entity_id)
        if quote is None:
            return messages
        enquiry = db.get(Enquiry, quote.enquiry_id)
        if enquiry is None or not enquiry.email:
            return messages
        messages.append(
            EmailMessagePayload(
                to=enquiry.email,
                subject=f"Quote revision {quote.revision} for enquiry {enquiry.reference}",
                text_body=(
                    f"Hello {enquiry.name},\n\n"
                    f"Please find quote revision {quote.revision} for reference {enquiry.reference}:\n"
                    f"Indicative range: {_format_inr(quote.low_paise)} to {_format_inr(quote.high_paise)}\n"
                    f"Valid until: {quote.valid_until or 'To be confirmed'}\n"
                    f"Assumptions: {quote.assumptions or 'Subject to final survey and route confirmation.'}\n\n"
                    "Reply or contact our team to accept or ask questions."
                ),
            )
        )
        return messages

    return messages


def process_outbox_batch(
    db: Session,
    settings: Settings,
    *,
    limit: int = 25,
    sender=send_email,
) -> OutboxRunResponse:
    """Lease due outbox events, deliver notifications, and apply retry backoff."""
    now = datetime.now(UTC)
    lease_until = now + timedelta(seconds=settings.outbox_lease_seconds)

    query = (
        select(OutboxEvent)
        .where(
            or_(
                (OutboxEvent.status == "pending") & (OutboxEvent.next_attempt_at <= now),
                (OutboxEvent.status == "processing") & (OutboxEvent.locked_until.is_not(None)) & (OutboxEvent.locked_until <= now),
            )
        )
        .order_by(OutboxEvent.next_attempt_at.asc(), OutboxEvent.created_at.asc())
        .limit(limit)
    )

    if db.bind is not None and db.bind.dialect.name == "postgresql":
        query = query.with_for_update(skip_locked=True)

    events = list(db.scalars(query).all())
    for ev in events:
        ev.status = "processing"
        ev.attempt_count += 1
        ev.locked_until = lease_until
    db.commit()

    delivered = 0
    retried = 0
    failed = 0

    for ev in events:
        try:
            emails = _build_emails_for_event(db, ev, settings)
            for message in emails:
                sender(message, settings)
            ev.status = "delivered"
            ev.delivered_at = datetime.now(UTC)
            ev.locked_until = None
            ev.last_error = None
            delivered += 1
        except Exception as exc:  # noqa: BLE001 — durable worker records error and retries safely
            reason = str(exc) if isinstance(exc, EmailDeliveryError) else type(exc).__name__
            ev.locked_until = None
            ev.last_error = reason[:500]
            if ev.attempt_count >= ev.max_attempts:
                ev.status = "failed"
                failed += 1
                log_event("error", "outbox.dead_letter", outbox_id=ev.id, event_type=ev.event_type, error=reason)
            else:
                delay = settings.outbox_base_backoff_seconds * (2 ** (ev.attempt_count - 1))
                ev.status = "pending"
                ev.next_attempt_at = datetime.now(UTC) + timedelta(seconds=delay)
                retried += 1
                log_event("warning", "outbox.retry_scheduled", outbox_id=ev.id, attempt=ev.attempt_count, delay_s=delay)
        db.commit()

    return OutboxRunResponse(claimed=len(events), delivered=delivered, retried=retried, failed=failed)


def main() -> None:
    parser = argparse.ArgumentParser(description="Run Gativana MoveWorks outbox delivery worker.")
    parser.add_argument("--once", action="store_true", help="Process a single batch and exit.")
    parser.add_argument("--interval", type=int, default=30, help="Seconds between polls when looping.")
    parser.add_argument("--limit", type=int, default=25, help="Max events per batch.")
    args = parser.parse_args()

    settings = get_settings()
    session_factory = get_session_factory()

    while True:
        with session_factory() as db:
            result = process_outbox_batch(db, settings, limit=args.limit)
            log_event("info", "outbox.batch_complete", **result.model_dump())
        if args.once:
            break
        time.sleep(max(5, args.interval))


if __name__ == "__main__":
    main()
