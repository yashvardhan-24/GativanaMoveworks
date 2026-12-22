"use client";

import { useEffect, useState } from "react";
import { ApiClientError, apiFetch, type ServiceItem } from "@/lib/api";
import { CITY_REGIONS, FALLBACK_SERVICES, MOVE_SIZE_OPTIONS } from "@/lib/data";
import { clearDraft, loadDraft, saveDraft } from "@/lib/drafts";
import { siteConfig } from "@/lib/site-config";

interface QuoteFormProps {
  services?: ServiceItem[];
  initialServiceSlug?: string;
  initialDestination?: string;
  compact?: boolean;
}

interface UploadResult {
  attachment_id: string;
  original_filename: string;
}

const ALL_CITIES = Object.values(CITY_REGIONS).flat().sort();

export function QuoteForm({
  services = FALLBACK_SERVICES,
  initialServiceSlug = "",
  initialDestination = "",
  compact = false,
}: QuoteFormProps) {
  const [serviceSlug, setServiceSlug] = useState(
    initialServiceSlug || services[0]?.slug || "household"
  );
  const [size, setSize] = useState("");
  const [originText, setOriginText] = useState("");
  const [destinationText, setDestinationText] = useState(initialDestination);
  const [moveDate, setMoveDate] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);

  const [attachmentIds, setAttachmentIds] = useState<string[]>([]);
  const [attachmentNames, setAttachmentNames] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  const [draftNote, setDraftNote] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>("");

  useEffect(() => {
    setIdempotencyKey(crypto.randomUUID());
    const saved = loadDraft();
    if (saved) {
      if (!initialServiceSlug && saved.serviceSlug) setServiceSlug(saved.serviceSlug);
      if (saved.size) setSize(saved.size);
      if (saved.originText) setOriginText(saved.originText);
      if (!initialDestination && saved.destinationText) setDestinationText(saved.destinationText);
      if (saved.moveDate) setMoveDate(saved.moveDate);
      setDraftNote("Saved route draft restored from this device (expires after 14 days).");
    }
  }, [initialServiceSlug, initialDestination]);

  useEffect(() => {
    if (initialDestination) {
      setDestinationText(initialDestination);
    }
  }, [initialDestination]);

  async function handlePhotoUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const files = event.target.files;
    if (!files || files.length === 0) return;
    setError(null);
    setUploading(true);
    try {
      const nextIds: string[] = [];
      const nextNames: string[] = [];
      for (const file of Array.from(files).slice(0, Math.max(0, 5 - attachmentIds.length))) {
        const fd = new FormData();
        fd.append("file", file);
        const result = await apiFetch<UploadResult>("/api/uploads", {
          method: "POST",
          body: fd,
        });
        nextIds.push(result.attachment_id);
        nextNames.push(result.original_filename);
      }
      setAttachmentIds((prev) => [...prev, ...nextIds]);
      setAttachmentNames((prev) => [...prev, ...nextNames]);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not upload photo.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  function handleSaveDraft() {
    const saved = saveDraft({ serviceSlug, size, originText, destinationText, moveDate });
    if (saved) {
      setDraftNote(
        "Route details saved on this device for 14 days. Phone, email, and photos are not stored locally."
      );
    } else {
      setDraftNote("Browser storage is unavailable on this device.");
    }
  }

  function handleClearDraft() {
    clearDraft();
    setDraftNote("Local draft removed from this device.");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!consent) {
      setError("Please tick the data use acknowledgement before submitting.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await apiFetch<{ reference: string; deduplicated: boolean }>(
        "/api/enquiries",
        {
          method: "POST",
          body: JSON.stringify({
            service_slug: serviceSlug,
            size: size || null,
            origin_text: originText,
            destination_text: destinationText,
            move_date: moveDate || null,
            name,
            phone,
            email: email || null,
            message: message || null,
            consent_accepted: consent,
            consent_version: siteConfig.consentVersion,
            idempotency_key: idempotencyKey || crypto.randomUUID(),
            attachment_ids: attachmentIds,
          }),
        }
      );
      clearDraft();
      setSubmittedRef(result.reference);
    } catch (err) {
      if (err instanceof ApiClientError) {
        const detail = err.fields.length
          ? `${err.message} (${err.fields.map((f) => `${f.field}: ${f.message}`).join("; ")})`
          : err.message;
        setError(detail);
      } else {
        setError("Could not reach the enquiry server. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedRef) {
    return (
      <div className="card" role="status" aria-live="polite">
        <span className="badge badge-accepted">Enquiry received</span>
        <h2 style={{ fontSize: 24, marginTop: 12 }}>Reference: {submittedRef}</h2>
        <p style={{ color: "var(--muted)", marginTop: 8, fontSize: 14 }}>
          Your domestic move enquiry has been saved for staff review. Please keep this reference
          number. Submitting an enquiry does not confirm a booking or final price.
        </p>
        <div style={{ marginTop: 18, display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button
            type="button"
            className="button button-outline button-sm"
            onClick={() => {
              setSubmittedRef(null);
              setIdempotencyKey(crypto.randomUUID());
              setAttachmentIds([]);
              setAttachmentNames([]);
              setConsent(false);
            }}
          >
            Submit another enquiry
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="card" onSubmit={handleSubmit} noValidate>
      <div style={{ marginBottom: 16 }}>
        <span className="eyebrow" style={{ marginBottom: 6 }}>
          Request a quote
        </span>
        <h2 style={{ fontSize: compact ? 22 : 26 }}>Plan your domestic move</h2>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}
      {draftNote && (
        <div className="alert alert-info" role="status">
          {draftNote}
        </div>
      )}

      <div className="form-grid-2">
        <div className="field">
          <label htmlFor={`service-${compact ? "c" : "f"}`}>Service *</label>
          <select
            id={`service-${compact ? "c" : "f"}`}
            value={serviceSlug}
            onChange={(e) => setServiceSlug(e.target.value)}
            required
          >
            {services.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor={`size-${compact ? "c" : "f"}`}>Size / scope</label>
          <select
            id={`size-${compact ? "c" : "f"}`}
            value={size}
            onChange={(e) => setSize(e.target.value)}
          >
            {MOVE_SIZE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-grid-2">
        <div className="field">
          <label htmlFor={`origin-${compact ? "c" : "f"}`}>Moving from *</label>
          <input
            id={`origin-${compact ? "c" : "f"}`}
            list="gativana-india-cities"
            placeholder="City or PIN in India"
            value={originText}
            onChange={(e) => setOriginText(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor={`dest-${compact ? "c" : "f"}`}>Moving to *</label>
          <input
            id={`dest-${compact ? "c" : "f"}`}
            list="gativana-india-cities"
            placeholder="Destination city or state"
            value={destinationText}
            onChange={(e) => setDestinationText(e.target.value)}
            required
          />
        </div>
      </div>

      <datalist id="gativana-india-cities">
        {ALL_CITIES.map((city) => (
          <option key={city} value={city} />
        ))}
      </datalist>

      <div className="form-grid-2">
        <div className="field">
          <label htmlFor={`date-${compact ? "c" : "f"}`}>Preferred move date</label>
          <input
            id={`date-${compact ? "c" : "f"}`}
            type="date"
            value={moveDate}
            onChange={(e) => setMoveDate(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor={`name-${compact ? "c" : "f"}`}>Your name *</label>
          <input
            id={`name-${compact ? "c" : "f"}`}
            autoComplete="name"
            placeholder="Full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
      </div>

      <div className="form-grid-2">
        <div className="field">
          <label htmlFor={`phone-${compact ? "c" : "f"}`}>Phone number *</label>
          <input
            id={`phone-${compact ? "c" : "f"}`}
            type="tel"
            autoComplete="tel"
            placeholder="+91 98765 43210"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor={`email-${compact ? "c" : "f"}`}>Email (for acknowledgement)</label>
          <input
            id={`email-${compact ? "c" : "f"}`}
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      </div>

      {!compact && (
        <>
          <div className="field">
            <label htmlFor="quote-notes">Access, lift, or packing notes</label>
            <textarea
              id="quote-notes"
              placeholder="Floor level, fragile items, or flexible dates"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="quote-photos">Optional photos (JPEG/PNG/WebP, max 5 MB each)</label>
            <input
              id="quote-photos"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              disabled={uploading || attachmentIds.length >= 5}
              onChange={handlePhotoUpload}
            />
            {attachmentNames.length > 0 && (
              <small style={{ color: "var(--green)" }}>
                Uploaded privately: {attachmentNames.join(", ")}
              </small>
            )}
          </div>
        </>
      )}

      <label
        style={{
          display: "flex",
          gap: 10,
          alignItems: "flex-start",
          fontSize: 12,
          color: "var(--muted)",
          marginBottom: 14,
          cursor: "pointer",
        }}
      >
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          style={{ marginTop: 2 }}
        />
        <span>
          I understand this submits my enquiry for quote review (not a confirmed booking). Details
          are used solely to prepare a quote and retained for up to {siteConfig.retentionDays} days
          unless extended for active service. See <a href="/privacy" style={{ textDecoration: "underline" }}>Privacy</a>.
        </span>
      </label>

      <button type="submit" className="button button-primary button-full" disabled={submitting || uploading}>
        {submitting ? "Submitting enquiry..." : "Request a quote →"}
      </button>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 10,
          marginTop: 12,
          flexWrap: "wrap",
          fontSize: 12,
        }}
      >
        <button
          type="button"
          onClick={handleSaveDraft}
          style={{
            background: "none",
            border: 0,
            color: "var(--navy)",
            fontWeight: 700,
            cursor: "pointer",
            padding: 0,
          }}
        >
          + Save route draft on this device
        </button>
        <button
          type="button"
          onClick={handleClearDraft}
          style={{
            background: "none",
            border: 0,
            color: "var(--muted)",
            cursor: "pointer",
            padding: 0,
          }}
        >
          Clear draft
        </button>
      </div>
      <p style={{ fontSize: 11, color: "var(--muted)", marginTop: 8 }}>
        Drafts stay in this browser only and can be seen by others on a shared device.
      </p>
    </form>
  );
}
