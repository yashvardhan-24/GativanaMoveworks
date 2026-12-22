import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { type ServiceItem } from "@/lib/api";
import { FALLBACK_SERVICES } from "@/lib/data";
import { buildPageMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";

async function loadService(slug: string): Promise<ServiceItem | null> {
  try {
    const res = await fetch(`${siteConfig.apiBaseUrl}/api/services/${encodeURIComponent(slug)}`, {
      next: { revalidate: 60 },
    });
    if (res.status === 404) return null;
    if (!res.ok) return FALLBACK_SERVICES.find((s) => s.slug === slug) || null;
    return (await res.json()) as ServiceItem;
  } catch {
    return FALLBACK_SERVICES.find((s) => s.slug === slug) || null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = await loadService(slug);
  if (!service) return buildPageMetadata({ title: "Service Not Found", description: "Requested service is unavailable.", path: `/services/${slug}`, noIndex: true });

  return buildPageMetadata({
    title: `${service.name} Across India`,
    description: `${service.summary} ${service.description}`.slice(0, 160),
    path: `/services/${service.slug}`,
    keywords: [service.name, `${service.name} India`, "domestic road relocation", "moving quote India"],
  });
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const service = await loadService(slug);
  if (!service) notFound();

  const baseUrl = siteConfig.siteUrl.replace(/\/$/, "");
  const serviceJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.name,
    description: service.description,
    areaServed: { "@type": "Country", name: "India" },
    provider: {
      "@type": "MovingCompany",
      name: siteConfig.businessName,
      url: baseUrl,
    },
  };

  const breadcrumbJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${baseUrl}/` },
      { "@type": "ListItem", position: 2, name: service.name, item: `${baseUrl}/services/${service.slug}` },
    ],
  };

  return (
    <section className="section">
      <JsonLd data={serviceJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      <div className="container" style={{ maxWidth: 820 }}>
        <span className="eyebrow">Domestic road service</span>
        <h1 style={{ fontSize: "clamp(32px, 4.5vw, 48px)", marginBottom: 14 }}>
          {service.name}
        </h1>
        <p style={{ fontSize: 18, color: "var(--muted)", marginBottom: 24 }}>{service.summary}</p>
        <div className="card" style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 20, marginBottom: 10 }}>What to expect</h2>
          <p style={{ color: "var(--ink)", fontSize: 15, marginBottom: 16 }}>
            {service.description}
          </p>
          <p style={{ color: "var(--muted)", fontSize: 13 }}>
            Pricing is confirmed manually by staff after reviewing route distance, packing scope,
            volume, and building access. Enquiries do not confirm a booking.
          </p>
        </div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <Link
            href={`/quote?service=${encodeURIComponent(service.slug)}`}
            className="button button-primary"
          >
            Request quote for {service.short_label} →
          </Link>
          <Link href="/#services" className="button button-outline">
            All services
          </Link>
        </div>
      </div>
    </section>
  );
}
