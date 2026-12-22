from __future__ import annotations

from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import RateCard, Service
from app.schemas import EstimateRequest, EstimateResponse


def calculate_estimate(db: Session, req: EstimateRequest) -> EstimateResponse:
    """Estimate strictly from an active, business-approved rate card.

    Defaults to `manual_quote_required` until a signed-off rate card exists.
    Never invents numeric prices for unconfigured services or routes.
    """
    service = db.scalar(select(Service).where(Service.slug == req.service_slug, Service.enabled.is_(True)))
    if service is None:
        return EstimateResponse(
            status="manual_quote_required",
            message="Selected service requires manual confirmation from our team.",
        )

    today = date.today()
    rate_card = db.scalar(
        select(RateCard)
        .where(
            RateCard.service_id == service.id,
            RateCard.active.is_(True),
            RateCard.effective_from <= today,
        )
        .order_by(RateCard.effective_from.desc())
    )

    if rate_card is None or (rate_card.effective_to is not None and rate_card.effective_to < today):
        return EstimateResponse(
            status="manual_quote_required",
            message="No approved rate card is active yet. Submit an enquiry for a staff-confirmed quote.",
        )

    rules = rate_card.rules or {}
    if req.distance_km is None:
        return EstimateResponse(
            status="manual_quote_required",
            message="Route distance is required from an approved source before generating an indicative range.",
            rate_card_version=rate_card.version,
        )

    base_fee_paise = int(rules.get("base_fee_paise", 0))
    per_km_paise = int(rules.get("per_km_paise", 0))
    handling_paise = int(rules.get("handling_paise", 0))
    min_charge_paise = int(rules.get("min_charge_paise", 0))
    spread_pct = float(rules.get("spread_pct", 0.15))

    raw = max(min_charge_paise, int(base_fee_paise + req.distance_km * per_km_paise + handling_paise))
    low_paise = int(round(raw * (1.0 - spread_pct) / 10000) * 10000)
    high_paise = int(round(raw * (1.0 + spread_pct) / 10000) * 10000)

    return EstimateResponse(
        status="estimated",
        message="Indicative range only. Final amount is confirmed by staff after route and survey review.",
        currency="INR",
        low_paise=max(0, low_paise),
        high_paise=max(low_paise, high_paise),
        rate_card_version=rate_card.version,
        assumptions=[
            "Based on caller-supplied route distance; staff verifies final distance and access.",
            "Excludes optional storage, special crating, and applicable taxes unless stated in the final quote.",
        ],
    )
