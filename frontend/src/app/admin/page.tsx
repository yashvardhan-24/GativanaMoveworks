"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiClientError, apiFetch } from "@/lib/api";
import { siteConfig } from "@/lib/site-config";
import { getSupabaseBrowserClient } from "@/lib/supabase";

interface StaffMe {
  auth_user_id: string;
  email: string;
  display_name: string;
  role: string;
}

interface EnquirySummary {
  id: string;
  reference: string;
  enquiry_type: string;
  service_name: string | null;
  origin_text: string | null;
  destination_text: string | null;
  move_date: string | null;
  name: string;
  status: string;
  assigned_name: string | null;
  created_at: string;
}

interface PaginatedResult {
  items: EnquirySummary[];
  total: number;
  page: number;
  page_size: number;
}

export default function AdminInboxPage() {
  const router = useRouter();
  const [me, setMe] = useState<StaffMe | null>(null);
  const [data, setData] = useState<PaginatedResult | null>(null);
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadInbox = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const staff = await apiFetch<StaffMe>("/api/auth/me");
      setMe(staff);
      const params = new URLSearchParams();
      if (statusFilter) params.set("status", statusFilter);
      if (typeFilter) params.set("enquiry_type", typeFilter);
      if (search.trim()) params.set("q", search.trim());
      const res = await apiFetch<PaginatedResult>(`/api/admin/enquiries?${params.toString()}`);
      setData(res);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        router.push("/admin/login");
        return;
      }
      setError(err instanceof ApiClientError ? err.message : "Could not load enquiries.");
    } finally {
      setLoading(false);
    }
  }, [router, search, statusFilter, typeFilter]);

  useEffect(() => {
    loadInbox();
  }, [loadInbox]);

  async function handleLogout() {
    if (siteConfig.authMode === "supabase") {
      const supabase = getSupabaseBrowserClient();
      if (supabase) await supabase.auth.signOut();
    } else {
      await apiFetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    }
    router.push("/admin/login");
  }

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <div>
          <h1 style={{ fontSize: 28 }}>Enquiry Inbox</h1>
          {me && (
            <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 4 }}>
              Signed in as <strong>{me.display_name || me.email}</strong> ({me.role})
            </p>
          )}
        </div>
        <button type="button" className="button button-outline button-sm" onClick={handleLogout}>
          Sign out
        </button>
      </div>

      <div
        className="card"
        style={{
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
          alignItems: "end",
          padding: 16,
        }}
      >
        <div className="field" style={{ marginBottom: 0, minWidth: 220, flex: 1 }}>
          <label htmlFor="inbox-search">Search reference, name, or city</label>
          <input
            id="inbox-search"
            placeholder="e.g. GM-261221 or Mumbai"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="field" style={{ marginBottom: 0, minWidth: 150 }}>
          <label htmlFor="inbox-status">Status</label>
          <select
            id="inbox-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All statuses</option>
            <option value="new">New</option>
            <option value="reviewing">Reviewing</option>
            <option value="quoted">Quoted</option>
            <option value="accepted">Accepted</option>
            <option value="declined">Declined</option>
            <option value="closed">Closed</option>
          </select>
        </div>
        <div className="field" style={{ marginBottom: 0, minWidth: 150 }}>
          <label htmlFor="inbox-type">Type</label>
          <select
            id="inbox-type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="">All types</option>
            <option value="move">Move quote</option>
            <option value="contact">Contact message</option>
          </select>
        </div>
        <button type="button" className="button button-primary button-sm" onClick={loadInbox}>
          Refresh
        </button>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Reference</th>
              <th>Type / Service</th>
              <th>Customer</th>
              <th>Route</th>
              <th>Status</th>
              <th>Assigned</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7}>Loading enquiries...</td>
              </tr>
            ) : !data || data.items.length === 0 ? (
              <tr>
                <td colSpan={7}>No enquiries match your current filters.</td>
              </tr>
            ) : (
              data.items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <Link
                      href={`/admin/enquiries/${item.id}`}
                      style={{ fontWeight: 700, color: "var(--orange-hover)" }}
                    >
                      {item.reference}
                    </Link>
                  </td>
                  <td>{item.enquiry_type === "contact" ? "Contact" : item.service_name || "Move"}</td>
                  <td>{item.name}</td>
                  <td>
                    {item.origin_text || item.destination_text
                      ? `${item.origin_text || "-"} → ${item.destination_text || "-"}`
                      : "-"}
                  </td>
                  <td>
                    <span className={`badge badge-${item.status}`}>{item.status}</span>
                  </td>
                  <td>{item.assigned_name || "Unassigned"}</td>
                  <td>{new Date(item.created_at).toLocaleDateString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
