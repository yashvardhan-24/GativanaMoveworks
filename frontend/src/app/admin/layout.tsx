import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Staff Admin",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ minHeight: "100vh", background: "var(--surface-muted)" }}>
      <header
        style={{
          background: "var(--navy)",
          color: "#fff",
          borderBottom: "3px solid var(--orange)",
        }}
      >
        <div
          className="container"
          style={{
            minHeight: 64,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
            <Link href="/admin" style={{ fontWeight: 800, letterSpacing: "0.04em" }}>
              {siteConfig.businessName} · Staff Admin
            </Link>
            <Link href="/admin" style={{ fontSize: 13, color: "#d6e2ec" }}>
              Inbox
            </Link>
            <Link href="/admin/settings" style={{ fontSize: 13, color: "#d6e2ec" }}>
              Settings &amp; Outbox
            </Link>
          </div>
          <Link href="/" style={{ fontSize: 13, color: "#ffd3bf" }}>
            Public site →
          </Link>
        </div>
      </header>
      <main className="container" style={{ paddingBlock: 32 }}>
        {children}
      </main>
    </div>
  );
}
