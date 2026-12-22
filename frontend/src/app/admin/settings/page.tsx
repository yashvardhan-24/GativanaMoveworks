"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiClientError, apiFetch, type ServiceItem } from "@/lib/api";

interface OutboxItem {
  id: string;
  event_type: string;
  status: string;
  attempt_count: number;
  max_attempts: number;
  last_error: string | null;
  created_at: string;
}

export default function AdminSettingsPage() {
  const router = useRouter();
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [outbox, setOutbox] = useState<OutboxItem[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const outboxRes = await apiFetch<OutboxItem[]>("/api/admin/outbox");
      setOutbox(outboxRes);
      try {
        const svcRes = await apiFetch<ServiceItem[]>("/api/admin/services");
        setServices(svcRes);
      } catch {
        setServices([]);
      }
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        router.push("/admin/login");
        return;
      }
      setError(err instanceof ApiClientError ? err.message : "Insufficient permissions.");
    }
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function toggleService(service: ServiceItem) {
    setNotice(null);
    setError(null);
    try {
      await apiFetch(`/api/admin/services/${service.id}`, {
        method: "PATCH",
        body: JSON.stringify({ enabled: !service.enabled }),
      });
      setNotice(`${service.name} ${!service.enabled ? "enabled" : "disabled"}.`);
      await loadData();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not toggle service.");
    }
  }

  async function runOutboxNow() {
    setNotice(null);
    setError(null);
    try {
      const result = await apiFetch<{
        claimed: number;
        delivered: number;
        retried: number;
        failed: number;
      }>("/api/admin/outbox/run", { method: "POST" });
      setNotice(
        `Outbox batch ran: ${result.delivered} delivered, ${result.retried} retried, ${result.failed} failed.`
      );
      await loadData();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not trigger outbox worker.");
    }
  }

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <h1 style={{ fontSize: 28 }}>Settings &amp; Outbox Delivery</h1>
      {notice && <div className="alert alert-success">{notice}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {services.length > 0 && (
        <section className="card">
          <h2 style={{ fontSize: 18, marginBottom: 12 }}>Service visibility (owner only)</h2>
          <div style={{ display: "grid", gap: 10 }}>
            {services.map((svc) => (
              <div
                key={svc.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  paddingBlock: 8,
                  borderBottom: "1px solid var(--line)",
                }}
              >
                <div>
                  <strong>{svc.name}</strong>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>{svc.slug}</div>
                </div>
                <button
                  type="button"
                  className="button button-outline button-sm"
                  onClick={() => toggleService(svc)}
                >
                  {svc.enabled ? "Enabled (disable)" : "Disabled (enable)"}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 12,
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <h2 style={{ fontSize: 18 }}>Notification outbox</h2>
          <button type="button" className="button button-primary button-sm" onClick={runOutboxNow}>
            Run outbox batch (owner)
          </button>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Event</th>
                <th>Status</th>
                <th>Attempts</th>
                <th>Last error</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {outbox.length === 0 ? (
                <tr>
                  <td colSpan={5}>No outbox events recorded yet.</td>
                </tr>
              ) : (
                outbox.map((item) => (
                  <tr key={item.id}>
                    <td>{item.event_type}</td>
                    <td>
                      <span
                        className={`badge ${
                          item.status === "failed"
                            ? "badge-failed"
                            : item.status === "delivered"
                              ? "badge-accepted"
                              : "badge-reviewing"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td>
                      {item.attempt_count} / {item.max_attempts}
                    </td>
                    <td>{item.last_error || "-"}</td>
                    <td>{new Date(item.created_at).toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
