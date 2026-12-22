from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import Settings, get_settings
from app.db import Base, get_engine, get_session_factory
from app.models import LocalAuthCredential, Location, Service, StaffRole
from app.security import hash_password

DEFAULT_SERVICES = [
    {
        "slug": "household",
        "name": "Household shifting",
        "short_label": "House Shifting",
        "summary": "Local and intercity household moves across India.",
        "description": "Packing, loading, domestic road transport and unloading for 1 RK through 4+ BHK homes within India.",
        "enabled": True,
        "sort_order": 1,
    },
    {
        "slug": "office",
        "name": "Office relocation",
        "short_label": "Office Shifting",
        "summary": "Structured moves for offices, desks and equipment.",
        "description": "Coordinated relocation planning for small offices and commercial workspaces on domestic road routes.",
        "enabled": True,
        "sort_order": 2,
    },
    {
        "slug": "bike",
        "name": "Bike transportation",
        "short_label": "Bike Transport",
        "summary": "Two-wheeler relocation on domestic road routes.",
        "description": "Dedicated packing and road transport enquiries for motorcycles and scooters across Indian cities.",
        "enabled": True,
        "sort_order": 3,
    },
    {
        "slug": "car",
        "name": "Car transport",
        "short_label": "Car Transport",
        "summary": "Hatchback, sedan and SUV carrier enquiries.",
        "description": "Domestic road carrier enquiries for personal vehicles between Indian cities and states. Confirm service availability with staff.",
        "enabled": True,
        "sort_order": 4,
    },
    {
        "slug": "warehouse",
        "name": "Warehouse storage",
        "short_label": "Warehouse Storage",
        "summary": "Short- and long-term storage between moves.",
        "description": "Storage enquiries separated by duration and estimated volume before quotation.",
        "enabled": True,
        "sort_order": 5,
    },
    {
        "slug": "all-india-storage",
        "name": "All India storage",
        "short_label": "All India Storage",
        "summary": "Multi-city storage aligned with interstate moves.",
        "description": "Storage planning for households and offices relocating across state lines within India.",
        "enabled": True,
        "sort_order": 6,
    },
]

DEFAULT_REGIONS = {
    "North, West & Central India": [
        "Kannauj", "Delhi", "Jaipur", "Lucknow", "Chandigarh", "Dehradun", "Jammu", "Srinagar",
        "Agra", "Amritsar", "Kanpur", "Varanasi", "Ahmedabad", "Surat", "Vadodara",
        "Mumbai", "Pune", "Nashik", "Indore", "Bhopal", "Nagpur", "Raipur",
    ],
    "South, East & North East India": [
        "Bengaluru", "Chennai", "Hyderabad", "Kochi", "Coimbatore", "Madurai", "Mysuru",
        "Thiruvananthapuram", "Kolkata", "Patna", "Ranchi", "Bhubaneswar", "Guwahati",
        "Shillong", "Imphal", "Aizawl", "Gangtok", "Itanagar", "Vijayawada",
        "Visakhapatnam", "Goa",
    ],
}


def seed_database(db: Session, settings: Settings) -> None:
    for item in DEFAULT_SERVICES:
        if db.scalar(select(Service).where(Service.slug == item["slug"])) is None:
            db.add(Service(**item))

    for region, cities in DEFAULT_REGIONS.items():
        for city in cities:
            exists = db.scalar(select(Location).where(Location.city == city, Location.region == region))
            if exists is None:
                db.add(Location(city=city, region=region, serviceable="on_request"))

    # Seed local dev staff accounts ONLY when explicitly in local auth + non-production mode
    if settings.auth_mode == "local" and not settings.is_production:
        local_staff = [
            (settings.seed_owner_email, "Local Owner", "owner", settings.seed_owner_password),
            (settings.seed_coordinator_email, "Local Coordinator", "coordinator", settings.seed_coordinator_password),
            (settings.seed_viewer_email, "Local Viewer", "viewer", settings.seed_viewer_password),
        ]
        for email, display_name, role, password in local_staff:
            existing = db.scalar(select(StaffRole).where(StaffRole.email == email))
            if existing is None:
                existing = StaffRole(
                    email=email,
                    display_name=display_name,
                    role=role,
                    active=True,
                )
                db.add(existing)
                db.flush()
            cred = db.get(LocalAuthCredential, existing.auth_user_id)
            if cred is None:
                db.add(
                    LocalAuthCredential(
                        auth_user_id=existing.auth_user_id,
                        password_hash=hash_password(password),
                    )
                )

    db.commit()


def main() -> None:
    settings = get_settings()
    Base.metadata.create_all(bind=get_engine())
    with get_session_factory()() as db:
        seed_database(db, settings)
    print("Seed completed successfully.")


if __name__ == "__main__":
    main()
