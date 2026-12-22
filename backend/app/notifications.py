from __future__ import annotations

import smtplib
from dataclasses import dataclass
from email.message import EmailMessage

import httpx

from app.config import Settings
from app.security import log_event


@dataclass(frozen=True)
class EmailMessagePayload:
    to: str
    subject: str
    text_body: str


class EmailDeliveryError(RuntimeError):
    """Raised when an email provider fails to accept a message."""


def send_email(payload: EmailMessagePayload, settings: Settings) -> None:
    provider = settings.email_provider

    if provider == "console":
        log_event(
            "info",
            "email.console_sink",
            provider="console",
            subject=payload.subject,
            recipient_domain=payload.to.split("@")[-1] if "@" in payload.to else "unknown",
        )
        return

    if provider == "resend":
        if not settings.resend_api_key:
            raise EmailDeliveryError("RESEND_API_KEY is not configured")
        try:
            response = httpx.post(
                "https://api.resend.com/emails",
                headers={
                    "Authorization": f"Bearer {settings.resend_api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "from": settings.email_from,
                    "to": [payload.to],
                    "subject": payload.subject,
                    "text": payload.text_body,
                },
                timeout=10.0,
            )
            if response.status_code >= 400:
                raise EmailDeliveryError(f"Resend returned HTTP {response.status_code}")
        except httpx.HTTPError as exc:
            raise EmailDeliveryError(f"Resend network error: {type(exc).__name__}") from exc
        return

    if provider == "brevo":
        if not settings.brevo_api_key:
            raise EmailDeliveryError("BREVO_API_KEY is not configured")
        try:
            response = httpx.post(
                "https://api.brevo.com/v3/smtp/email",
                headers={
                    "api-key": settings.brevo_api_key,
                    "Content-Type": "application/json",
                },
                json={
                    "sender": {"email": settings.email_from, "name": "Gativana MoveWorks"},
                    "to": [{"email": payload.to}],
                    "subject": payload.subject,
                    "textContent": payload.text_body,
                },
                timeout=10.0,
            )
            if response.status_code >= 400:
                raise EmailDeliveryError(f"Brevo returned HTTP {response.status_code}")
        except httpx.HTTPError as exc:
            raise EmailDeliveryError(f"Brevo network error: {type(exc).__name__}") from exc
        return

    if provider == "smtp":
        if not settings.smtp_host:
            raise EmailDeliveryError("SMTP_HOST is not configured")
        msg = EmailMessage()
        msg["From"] = settings.email_from
        msg["To"] = payload.to
        msg["Subject"] = payload.subject
        msg.set_content(payload.text_body)
        try:
            with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as client:
                if settings.smtp_use_tls:
                    client.starttls()
                if settings.smtp_username and settings.smtp_password:
                    client.login(settings.smtp_username, settings.smtp_password)
                client.send_message(msg)
        except OSError as exc:
            raise EmailDeliveryError(f"SMTP error: {type(exc).__name__} ({exc.errno})") from exc
        return

    raise EmailDeliveryError(f"Unsupported email provider: {provider}")
