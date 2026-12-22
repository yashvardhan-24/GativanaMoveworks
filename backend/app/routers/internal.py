from __future__ import annotations

import hmac

from fastapi import APIRouter, Depends, Header, HTTPException, status
from sqlalchemy.orm import Session

from app.config import Settings, get_settings
from app.db import get_db
from app.schemas import OutboxRunRequest, OutboxRunResponse
from app.workers.outbox import process_outbox_batch

router = APIRouter(prefix="/api/internal", tags=["internal"])


@router.post("/outbox/run", response_model=OutboxRunResponse)
def trigger_outbox_batch(
    payload: OutboxRunRequest | None = None,
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> OutboxRunResponse:
    expected = f"Bearer {settings.cron_secret}"
    if not authorization or not settings.cron_secret or not hmac.compare_digest(authorization, expected):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid worker token")
    limit = payload.limit if payload else 25
    return process_outbox_batch(db, settings, limit=limit)
