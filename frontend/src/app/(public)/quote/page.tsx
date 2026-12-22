import { QuoteForm } from "@/components/QuoteForm";
import { type ServiceItem } from "@/lib/api";
import { FALLBACK_SERVICES } from "@/lib/data";
import { buildPageMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";

export const metadata = buildPageMetadata({
  title: "Request a Moving Quote",
  description:
    "Submit your domestic move route in India, optional photos, and preferred date to receive a reference ID for staff-reviewed quotation.",
  path: "/quote",
  keywords: ["moving quote India", "free relocation enquiry", "house shifting quote"],
});

async function loadPublicServices(): Promise<ServiceItem[]> {
  try {
    const res = await fetch(`${siteConfig.apiBaseUrl}/api/services`, {
      cache: "no-store",
    });
    if (!res.ok) return FALLBACK_SERVICES;
    const items = (await res.json()) as ServiceItem[];
    return items.length > 0 ? items : FALLBACK_SERVICES;
  } catch {
    return FALLBACK_SERVICES;
  }
}

export default async function QuotePage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string; to?: string }>;
}) {
  const [services, params] = await Promise.all([loadPublicServices(), searchParams]);

  return (
    <section className="section section-muted">
      <div className="container" style={{ maxWidth: 820 }}>
        <span className="eyebrow">Quote enquiry</span>
        <h1 style={{ fontSize: "clamp(30px, 4vw, 44px)", marginBottom: 10 }}>
          Tell us about your move
        </h1>
        <p style={{ color: "var(--muted)", marginBottom: 24 }}>
          Share your domestic route inside India and optional photos. You will receive a reference
          number immediately while staff review availability and prepare a quote revision.
        </p>
        <QuoteForm
          services={services}
          initialServiceSlug={params.service || ""}
          initialDestination={params.to || ""}
        />
      </div>
    </section>
  );
}
