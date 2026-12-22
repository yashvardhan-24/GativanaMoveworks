"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ApiClientError, apiFetch, formatInrFromPaise } from "@/lib/api";

interface StaffOption {
  auth_user_id: string;
  display_name: string;
  email: string;
  role: string;
}

interface QuoteItem {
  id: string;
  revision: number;
  low_paise: number;
  high_paise: number;
  assumptions: string | null;
  valid_until: string | null;
  sent_at: string | null;
  created_at: string;
}

interface EnquiryEventItem {
  id: string;
  event_type: string;
  note: string | null;
  created_at: string;
}

interface AttachmentItem {
  id: string;
  original_filename: string;
  size_bytes: number;
  scan_status: string;
  download_url: string | null;
}

interface EnquiryDetail {
  id: string;
  reference: string;
  enquiry_type: string;
  service_name: string | null;
  size: string | null;
  origin_text: string | null;
  destination_text: string | null;
  move_date: string | null;
  name: string;
  phone: string | null;
  email: string | null;
  message: string | null;
  status: string;
  assigned_to: string | null;
  events: EnquiryEventItem[];
  quotes: QuoteItem[];
  attachments: AttachmentItem[];
}

export default function AdminEnquiryDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [enquiry, setEnquiry] = useState<EnquiryDetail | null>(null);
  const [staffList, setStaffList] = useState<StaffOption[]>([]);
  const [nextStatus, setNextStatus] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [note, setNote] = useState("");
  const [lowInr, setLowInr] = useState("");
  const [highInr, setHighInr] = useState("");
  const [assumptions, setAssumptions] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    try {
      const [detail, staff] = await Promise.all([
        apiFetch<EnquiryDetail>(`/api/admin/enquiries/${params.id}`),
        apiFetch<StaffOption[]>("/api/admin/staff"),
      ]);
      setEnquiry(detail);
      setStaffList(staff);
      setNextStatus(detail.status);
      setAssigneeId(detail.assigned_to || "");
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        router.push("/admin/login");
        return;
      }
      setError(err instanceof ApiClientError ? err.message : "Could not load enquiry.");
    }
  }, [params.id, router]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  async function handleUpdate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);
    setError(null);
    try {
      await apiFetch(`/api/admin/enquiries/${params.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: nextStatus || null,
          assigned_to: assigneeId,
          note: note.trim() || null,
        }),
      });
      setNote("");
      setNotice("Enquiry updated and recorded in audit history.");
      await loadDetail();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Update failed.");
    }
  }

  async function handleCreateQuote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);
    setError(null);
    const lowPaise = Math.round(Number(lowInr) * 100);
    const highPaise = Math.round(Number(highInr) * 100);
    if (!Number.isFinite(lowPaise) || !Number.isFinite(highPaise) || lowPaise < 0) {
      setError("Enter valid non-negative INR amounts.");
      return;
    }
    try {
      await apiFetch(`/api/admin/enquiries/${params.id}/quotes`, {
        method: "POST",
        body: JSON.stringify({
          low_paise: lowPaise,
          high_paise: highPaise,
          assumptions: assumptions.trim() || null,
          line_items: [],
        }),
      });
      setLowInr("");
      setHighInr("");
      setAssumptions("");
      setNotice("Quote revision saved. Use 'Send quote' explicitly when ready.");
      await loadDetail();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not create quote.");
    }
  }

  async function handleSendQuote(quoteId: string) {
    setNotice(null);
    setError(null);
    try {
      await apiFetch(`/api/admin/quotes/${quoteId}/send`, { method: "POST" });
      setNotice("Quote queued for delivery in the outbox worker.");
      await loadDetail();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not queue quote.");
    }
  }

  if (!enquiry) {
    return (
      <div className="card">
        {error ? <div className="alert alert-error">{error}</div> : "Loading enquiry..."}
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <div>
        <Link href="/admin" style={{ fontSize: 13, color: "var(--orange-hover)", fontWeight: 700 }}>
          ← Back to inbox
        </Link>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            marginTop: 8,
            flexWrap: "wrap",
          }}
        >
          <h1 style={{ fontSize: 28 }}>{enquiry.reference}</h1>
          <span className={`badge badge-${enquiry.status}`}>{enquiry.status}</span>
        </div>
      </div>

      {notice && <div className="alert alert-success">{notice}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="grid-2" style={{ alignItems: "start" }}>
        <div style={{ display: "grid", gap: 20 }}>
          <section className="card" style={{ display: "grid", gap: 8, fontSize: 14 }}>
            <h2 style={{ fontSize: 18 }}>Customer &amp; move details</h2>
            <div><strong>Name:</strong> {enquiry.name}</div>
            <div><strong>Phone:</strong> {enquiry.phone || "-"}</div>
            <div><strong>Email:</strong> {enquiry.email || "-"}</div>
            <div><strong>Type:</strong> {enquiry.enquiry_type}</div>
            <div><strong>Service:</strong> {enquiry.service_name || "-"}</div>
            <div><strong>Size:</strong> {enquiry.size || "-"}</div>
            <div>
              <strong>Route:</strong>{" "}
              {enquiry.origin_text || "-"} → {enquiry.destination_text || "-"}
            </div>
            <div><strong>Preferred date:</strong> {enquiry.move_date || "Flexible"}</div>
            {enquiry.message && (
              <div>
                <strong>Notes:</strong> {enquiry.message}
              </div>
            )}
          </section>

          <form className="card" onSubmit={handleUpdate}>
            <h2 style={{ fontSize: 18, marginBottom: 12 }}>Status, assignment &amp; note</h2>
            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="detail-status">Status</label>
                <select
                  id="detail-status"
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                >
                  <option value="new">new</option>
                  <option value="reviewing">reviewing</option>
                  <option value="quoted">quoted</option>
                  <option value="accepted">accepted</option>
                  <option value="declined">declined</option>
                  <option value="closed">closed</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="detail-assignee">Assigned staff</label>
                <select
                  id="detail-assignee"
                  value={assigneeId}
                  onChange={(e) => setAssigneeId(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {staffList.map((s) => (
                    <option key={s.auth_user_id} value={s.auth_user_id}>
                      {s.display_name || s.email} ({s.role})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="field">
              <label htmlFor="detail-note">Internal note</label>
              <textarea
                id="detail-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add survey notes or follow-up status"
              />
            </div>
            <button type="submit" className="button button-primary button-sm">
              Save update
            </button>
          </form>

          <section className="card">
            <h2 style={{ fontSize: 18, marginBottom: 10 }}>Private attachments</h2>
            {enquiry.attachments.length === 0 ? (
              <p style={{ color: "var(--muted)", fontSize: 13 }}>No photos attached.</p>
            ) : (
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13 }}>
                {enquiry.attachments.map((att) => (
                  <li key={att.id}>
                    {att.original_filename} ({Math.round(att.size_bytes / 1024)} KB) —{" "}
                    <strong>{att.scan_status}</strong>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div style={{ display: "grid", gap: 20 }}>
          <form className="card" onSubmit={handleCreateQuote}>
            <h2 style={{ fontSize: 18, marginBottom: 12 }}>Create quote revision</h2>
            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="quote-low">Low estimate (INR)</label>
                <input
                  id="quote-low"
                  type="number"
                  min="0"
                  value={lowInr}
                  onChange={(e) => setLowInr(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="quote-high">High estimate (INR)</label>
                <input
                  id="quote-high"
                  type="number"
                  min="0"
                  value={highInr}
                  onChange={(e) => setHighInr(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="quote-assumptions">Assumptions &amp; exclusions</label>
              <textarea
                id="quote-assumptions"
                value={assumptions}
                onChange={(e) => setAssumptions(e.target.value)}
                placeholder="Floor access, taxes, packing material scope"
              />
            </div>
            <button type="submit" className="button button-outline button-sm">
              Save immutable revision
            </button>
          </form>

          <section className="card">
            <h2 style={{ fontSize: 18, marginBottom: 12 }}>Quote revisions</h2>
            {enquiry.quotes.length === 0 ? (
              <p style={{ color: "var(--muted)", fontSize: 13 }}>No quote revisions yet.</p>
            ) : (
              <div style={{ display: "grid", gap: 12 }}>
                {enquiry.quotes.map((qt) => (
                  <article
                    key={qt.id}
                    style={{
                      border: "1px solid var(--line)",
                      borderRadius: 10,
                      padding: 12,
                      fontSize: 13,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 10,
                        flexWrap: "wrap",
                      }}
                    >
                      <strong>
                        Rev {qt.revision}: {formatInrFromPaise(qt.low_paise)} –{" "}
                        {formatInrFromPaise(qt.high_paise)}
                      </strong>
                      {qt.sent_at ? (
                        <span className="badge badge-accepted">Queued / Sent</span>
                      ) : (
                        <button
                          type="button"
                          className="button button-primary button-sm"
                          onClick={() => handleSendQuote(qt.id)}
                        >
                          Send quote
                        </button>
                      )}
                    </div>
                    {qt.assumptions && (
                      <p style={{ color: "var(--muted)", marginTop: 6 }}>{qt.assumptions}</p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="card">
            <h2 style={{ fontSize: 18, marginBottom: 12 }}>Audit trail</h2>
            <div style={{ display: "grid", gap: 10, fontSize: 13 }}>
              {enquiry.events.map((ev) => (
                <div
                  key={ev.id}
                  style={{ borderLeft: "3px solid var(--orange)", paddingLeft: 10 }}
                >
                  <strong>{ev.event_type}</strong>
                  <div style={{ color: "var(--muted)", fontSize: 11 }}>
                    {new Date(ev.created_at).toLocaleString()}
                  </div>
                  {ev.note && <p style={{ marginTop: 4 }}>{ev.note}</p>}
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
