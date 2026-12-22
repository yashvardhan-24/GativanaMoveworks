"use client";

import { useState } from "react";
import { ApiClientError, apiFetch } from "@/lib/api";
import { siteConfig } from "@/lib/site-config";

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!consent) {
      setError("Please tick the data use acknowledgement.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch<{ reference: string }>("/api/contact", {
        method: "POST",
        body: JSON.stringify({
          name,
          email,
          phone: phone || null,
          message,
          consent_accepted: consent,
          consent_version: siteConfig.consentVersion,
          idempotency_key: crypto.randomUUID(),
        }),
      });
      setReference(res.reference);
      setName("");
      setEmail("");
      setPhone("");
      setMessage("");
      setConsent(false);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not send message.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="card" onSubmit={handleSubmit} noValidate>
      <h2 style={{ fontSize: 24, marginBottom: 14 }}>Send a message</h2>
      {reference && (
        <div className="alert alert-success" role="status">
          Message received. Reference: <strong>{reference}</strong>. Our team will follow up.
        </div>
      )}
      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}
      <div className="field">
        <label htmlFor="contact-name">Name *</label>
        <input
          id="contact-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>
      <div className="form-grid-2">
        <div className="field">
          <label htmlFor="contact-email">Email *</label>
          <input
            id="contact-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="contact-phone">Phone (optional)</label>
          <input
            id="contact-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
      </div>
      <div className="field">
        <label htmlFor="contact-message">Message *</label>
        <textarea
          id="contact-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          required
        />
      </div>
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
          Messages are routed to the staff inbox and used solely to respond to your enquiry.
        </span>
      </label>
      <button type="submit" className="button button-primary" disabled={submitting}>
        {submitting ? "Sending..." : "Send message →"}
      </button>
    </form>
  );
}
