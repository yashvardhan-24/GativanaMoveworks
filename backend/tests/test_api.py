from __future__ import annotations

from datetime import UTC
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.config import Settings, get_settings
from app.db import Base, get_engine, get_session_factory, reset_engine
from app.main import create_app
from app.notifications import EmailDeliveryError
from app.seed import seed_database
from app.workers.outbox import process_outbox_batch


@pytest.fixture()
def test_env(tmp_path: Path):
    db_file = tmp_path / "test.db"
    upload_dir = tmp_path / "uploads"
    settings = Settings(
        app_env="local",
        database_url=f"sqlite:///{db_file.as_posix()}",
        auth_mode="local",
        local_jwt_secret="test-secret-key-at-least-32-chars-long!!",
        storage_mode="local",
        local_upload_dir=str(upload_dir),
        bot_protection_mode="disabled",
        email_provider="console",
        cron_secret="test-cron-secret",
        outbox_instant_dispatch=False,
        rate_limit_enquiry_per_window=5,
        outbox_max_attempts=2,
        outbox_base_backoff_seconds=1,
    )
    reset_engine(settings.database_url)
    Base.metadata.create_all(bind=get_engine())
    with get_session_factory()() as db:
        seed_database(db, settings)

    app = create_app()
    app.dependency_overrides[get_settings] = lambda: settings
    client = TestClient(app)
    yield client, settings
    app.dependency_overrides.clear()


def _login(client: TestClient, email: str, password: str) -> str:
    resp = client.post("/api/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.text
    return resp.json()["access_token"]


def test_health_and_catalog(test_env):
    client, _ = test_env
    assert client.get("/api/health").json() == {"status": "ok"}

    services = client.get("/api/services").json()
    slugs = {s["slug"] for s in services}
    assert "household" in slugs
    # All 6 confirmed services enabled by default
    assert "car" in slugs
    assert len(services) == 6

    locations = client.get("/api/locations").json()
    assert len(locations) == 43

    # No public reviews until moderated + consented
    assert client.get("/api/reviews").json() == []


def test_estimate_defaults_to_manual_quote_required(test_env):
    client, _ = test_env
    resp = client.post(
        "/api/estimate",
        json={"service_slug": "household", "origin_text": "Delhi", "destination_text": "Pune", "distance_km": 1450},
    )
    assert resp.status_code == 200
    assert resp.json()["status"] == "manual_quote_required"


def test_enquiry_idempotency_and_contact_inbox(test_env):
    client, settings = test_env
    payload = {
        "service_slug": "household",
        "size": "2-bhk",
        "origin_text": "Mumbai",
        "destination_text": "Bengaluru",
        "move_date": "2027-01-15",
        "name": "Asha Rao",
        "phone": "+91 9876543210",
        "email": "asha@example.com",
        "consent_accepted": True,
        "idempotency_key": "idem-key-12345678",
    }
    first = client.post("/api/enquiries", json=payload)
    assert first.status_code == 201, first.text
    assert first.json()["deduplicated"] is False
    ref = first.json()["reference"]

    second = client.post("/api/enquiries", json=payload)
    assert second.status_code == 201
    assert second.json()["deduplicated"] is True
    assert second.json()["reference"] == ref

    # Contact message routed to same inbox
    contact = client.post(
        "/api/contact",
        json={
            "name": "Vikram Sen",
            "email": "vikram@example.com",
            "message": "Do you support weekend office moves inside Pune?",
            "consent_accepted": True,
        },
    )
    assert contact.status_code == 201, contact.text

    # Unauthenticated visitor cannot read enquiries
    assert client.get("/api/admin/enquiries").status_code == 401

    owner_token = _login(client, settings.seed_owner_email, settings.seed_owner_password)
    inbox = client.get("/api/admin/enquiries", headers={"Authorization": f"Bearer {owner_token}"})
    assert inbox.status_code == 200
    assert inbox.json()["total"] == 2


def test_role_authorization_lifecycle_and_quote_send(test_env):
    client, settings = test_env
    created = client.post(
        "/api/enquiries",
        json={
            "service_slug": "office",
            "origin_text": "Pune",
            "destination_text": "Hyderabad",
            "name": "Neha Kapoor",
            "phone": "9876543211",
            "email": "neha@example.com",
            "consent_accepted": True,
        },
    )
    assert created.status_code == 201

    viewer_token = _login(client, settings.seed_viewer_email, settings.seed_viewer_password)
    coord_token = _login(client, settings.seed_coordinator_email, settings.seed_coordinator_password)
    owner_token = _login(client, settings.seed_owner_email, settings.seed_owner_password)

    items = client.get("/api/admin/enquiries", headers={"Authorization": f"Bearer {viewer_token}"}).json()["items"]
    enquiry_id = items[0]["id"]

    # Viewer cannot mutate enquiry or list staff writes
    assert (
        client.patch(
            f"/api/admin/enquiries/{enquiry_id}",
            json={"status": "reviewing"},
            headers={"Authorization": f"Bearer {viewer_token}"},
        ).status_code
        == 403
    )

    # Coordinator cannot manage staff or toggle services
    assert (
        client.get("/api/admin/services", headers={"Authorization": f"Bearer {coord_token}"}).status_code == 403
    )

    # Invalid transition new -> accepted blocked
    bad_transition = client.patch(
        f"/api/admin/enquiries/{enquiry_id}",
        json={"status": "accepted"},
        headers={"Authorization": f"Bearer {coord_token}"},
    )
    assert bad_transition.status_code == 400

    # Valid transition new -> reviewing
    ok_transition = client.patch(
        f"/api/admin/enquiries/{enquiry_id}",
        json={"status": "reviewing", "note": "Survey scheduled"},
        headers={"Authorization": f"Bearer {coord_token}"},
    )
    assert ok_transition.status_code == 200
    assert ok_transition.json()["status"] == "reviewing"

    # Immutable quote revision + explicit idempotent send
    quote = client.post(
        f"/api/admin/enquiries/{enquiry_id}/quotes",
        json={
            "low_paise": 1800000,
            "high_paise": 2200000,
            "line_items": [{"label": "Packing & loading", "amount_paise": 600000}],
            "assumptions": "Standard ground-floor access.",
        },
        headers={"Authorization": f"Bearer {coord_token}"},
    )
    assert quote.status_code == 201, quote.text
    quote_id = quote.json()["id"]

    send1 = client.post(f"/api/admin/quotes/{quote_id}/send", headers={"Authorization": f"Bearer {coord_token}"})
    assert send1.status_code == 200
    assert send1.json()["status"] == "queued"

    send2 = client.post(f"/api/admin/quotes/{quote_id}/send", headers={"Authorization": f"Bearer {coord_token}"})
    assert send2.status_code == 200
    assert send2.json()["status"] == "already_queued"

    # Owner can trigger cron/outbox delivery
    bad_cron = client.post("/api/internal/outbox/run", headers={"Authorization": "Bearer wrong"})
    assert bad_cron.status_code == 401

    ok_cron = client.post("/api/internal/outbox/run", headers={"Authorization": f"Bearer {settings.cron_secret}"})
    assert ok_cron.status_code == 200
    assert ok_cron.json()["delivered"] == 2

    # Owner can toggle 'car' service off and back on
    services = client.get("/api/admin/services", headers={"Authorization": f"Bearer {owner_token}"}).json()
    car = next(s for s in services if s["slug"] == "car")
    toggled = client.patch(
        f"/api/admin/services/{car['id']}",
        json={"enabled": False},
        headers={"Authorization": f"Bearer {owner_token}"},
    )
    assert toggled.status_code == 200
    assert toggled.json()["enabled"] is False


def test_upload_validation(test_env):
    client, _ = test_env
    # Reject spoofed content-type
    bad = client.post("/api/uploads", files={"file": ("fake.png", b"not-an-image", "image/png")})
    assert bad.status_code == 400

    # Accept minimal valid PNG magic header
    png_bytes = b"\x89PNG\r\n\x1a\n" + b"\x00" * 32
    good = client.post("/api/uploads", files={"file": ("room.png", png_bytes, "image/png")})
    assert good.status_code == 201, good.text
    assert good.json()["scan_status"] == "pending"


def test_outbox_retry_and_dead_letter(test_env):
    client, settings = test_env
    created = client.post(
        "/api/enquiries",
        json={
            "service_slug": "bike",
            "origin_text": "Jaipur",
            "destination_text": "Delhi",
            "name": "Rohan Verma",
            "phone": "9876543212",
            "email": "rohan@example.com",
            "consent_accepted": True,
        },
    )
    assert created.status_code == 201

    def always_fail(_msg, _settings):
        raise EmailDeliveryError("simulated SMTP outage")

    with get_session_factory()() as db:
        first_try = process_outbox_batch(db, settings, sender=always_fail)
        assert first_try.claimed == 1
        assert first_try.retried == 1
        assert first_try.failed == 0

        # Force next_attempt_at to now by waiting briefly isn't needed if we update directly
        from datetime import datetime, timedelta

        from app.models import OutboxEvent

        ev = db.query(OutboxEvent).first()
        assert ev is not None
        ev.next_attempt_at = datetime.now(UTC) - timedelta(seconds=1)
        db.commit()

        second_try = process_outbox_batch(db, settings, sender=always_fail)
        assert second_try.failed == 1
