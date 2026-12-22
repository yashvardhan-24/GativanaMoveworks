"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { clearDraft, loadDraft, type SafeEnquiryDraft } from "@/lib/drafts";
import { siteConfig } from "@/lib/site-config";

const SERVICE_LINKS = [
  { href: "/services/household", label: "House Shifting" },
  { href: "/services/office", label: "Office Shifting" },
  { href: "/services/bike", label: "Bike Transportation" },
  { href: "/services/car", label: "Car Transport" },
  { href: "/services/warehouse", label: "Warehouse Services" },
  { href: "/services/all-india-storage", label: "All India Storage" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [draftOpen, setDraftOpen] = useState(false);
  const [draft, setDraft] = useState<SafeEnquiryDraft | null>(null);

  useEffect(() => {
    setDraft(loadDraft());
  }, [draftOpen]);

  function closeMenus() {
    setOpen(false);
    document
      .querySelectorAll<HTMLDetailsElement>("#primary-nav details[open]")
      .forEach((d) => d.removeAttribute("open"));
  }

  function handleDropdownToggle(event: React.SyntheticEvent<HTMLDetailsElement>) {
    const current = event.currentTarget;
    if (!current.open) return;
    document
      .querySelectorAll<HTMLDetailsElement>("#primary-nav details[open]")
      .forEach((d) => {
        if (d !== current) d.removeAttribute("open");
      });
  }

  function handleClearDraft() {
    clearDraft();
    setDraft(null);
  }

  return (
    <>
      <div className="topline">
        <div className="container topline-inner">
          <span>{siteConfig.businessName} · Domestic road relocation across India</span>
          <span>
            {siteConfig.phone ? (
              <a href={`tel:${siteConfig.phone}`}>{siteConfig.phone}</a>
            ) : (
              "India-only · Road moves · No sea or overseas freight"
            )}
          </span>
        </div>
      </div>

      <header className="site-header">
        <div className="container nav-wrap">
          <Link className="brand" href="/" aria-label={`${siteConfig.businessName} home`}>
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 40 40">
                <path d="M5 10h21v17H5zM26 16h6l5 6v5H26z" />
                <path d="M10 27a4 4 0 1 0 8 0m11 0a4 4 0 1 0 8 0" />
                <path d="M8 15h9M8 20h7" />
              </svg>
            </span>
            <span className="brand-type">
              <strong>GATIVANA</strong>
              <small>MOVEWORKS INDIA</small>
            </span>
          </Link>

          <button
            className="menu-toggle"
            type="button"
            aria-expanded={open}
            aria-controls="primary-nav"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? "Close" : "Menu"}
          </button>

          <nav
            id="primary-nav"
            className={`primary-nav${open ? " is-open" : ""}`}
            aria-label="Primary navigation"
          >
            <Link href="/#home" onClick={closeMenus}>
              Home
            </Link>
            <Link href="/#about" onClick={closeMenus}>
              About
            </Link>

            <details className="nav-dropdown" onToggle={handleDropdownToggle}>
              <summary>Services</summary>
              <div className="nav-menu">
                <Link href="/#services" onClick={closeMenus}>
                  All Services
                </Link>
                {SERVICE_LINKS.map((item) => (
                  <Link key={item.href} href={item.href} onClick={closeMenus}>
                    {item.label}
                  </Link>
                ))}
              </div>
            </details>

            <Link href="/#locations" onClick={closeMenus}>
              Locations
            </Link>
            <Link href="/#gallery" onClick={closeMenus}>
              Gallery
            </Link>
            <Link href="/#reviews" onClick={closeMenus}>
              Reviews
            </Link>

            <details className="nav-dropdown" onToggle={handleDropdownToggle}>
              <summary>Contact</summary>
              <div className="nav-menu">
                <Link href="/#contact" onClick={closeMenus}>
                  Contact details
                </Link>
                <Link href="/quote" onClick={closeMenus}>
                  Get a free quote
                </Link>
                <Link href="/#faq" onClick={closeMenus}>
                  FAQs
                </Link>
              </div>
            </details>

            <Link href="/#how-it-works" onClick={closeMenus}>
              Our Process
            </Link>

            <button
              type="button"
              className="nav-saved-btn"
              onClick={() => {
                closeMenus();
                setDraftOpen(true);
              }}
            >
              <span>▣ Saved</span>
              <span className="nav-saved-count">{draft ? 1 : 0}</span>
            </button>

            <Link href="/#quote" className="nav-cta" onClick={closeMenus}>
              Get a Quote
            </Link>
          </nav>
        </div>
      </header>

      {draftOpen && (
        <div
          className="drafts-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="saved-drafts-title"
          onClick={() => setDraftOpen(false)}
        >
          <div
            className="card"
            style={{ width: "min(480px, 100%)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "start",
                gap: 12,
                paddingBottom: 14,
                borderBottom: "1px solid var(--line)",
              }}
            >
              <div>
                <span className="eyebrow" style={{ marginBottom: 4 }}>
                  Local browser draft
                </span>
                <h2 id="saved-drafts-title" style={{ fontSize: 22 }}>
                  Saved enquiry draft
                </h2>
              </div>
              <button
                type="button"
                className="button button-outline button-sm"
                onClick={() => setDraftOpen(false)}
              >
                ×
              </button>
            </div>

            {!draft ? (
              <div style={{ paddingBlock: 22, textAlign: "center", color: "var(--muted)" }}>
                <strong style={{ display: "block", color: "var(--navy)", marginBottom: 4 }}>
                  No draft saved yet
                </strong>
                <span style={{ fontSize: 13 }}>
                  Save route details from the quote form to reopen them on this device.
                </span>
              </div>
            ) : (
              <div style={{ paddingBlock: 16, display: "grid", gap: 8, fontSize: 14 }}>
                <div>
                  <strong>Route:</strong> {draft.originText || "Not set"} →{" "}
                  {draft.destinationText || "Not set"}
                </div>
                <div>
                  <strong>Service:</strong> {draft.serviceSlug}
                  {draft.size ? ` · ${draft.size}` : ""}
                </div>
                <div>
                  <strong>Preferred date:</strong> {draft.moveDate || "Flexible"}
                </div>
                <small style={{ color: "var(--muted)" }}>
                  Expires {new Date(draft.expiresAt).toLocaleDateString()}. Phone, email, and
                  photos are never saved in browser drafts.
                </small>
                <div style={{ display: "flex", gap: 10, marginTop: 8, flexWrap: "wrap" }}>
                  <Link
                    href={`/quote?service=${encodeURIComponent(draft.serviceSlug)}${
                      draft.destinationText ? `&to=${encodeURIComponent(draft.destinationText)}` : ""
                    }`}
                    className="button button-primary button-sm"
                    onClick={() => setDraftOpen(false)}
                  >
                    Open in quote form →
                  </Link>
                  <button
                    type="button"
                    className="button button-outline button-sm"
                    onClick={handleClearDraft}
                  >
                    Delete draft
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
