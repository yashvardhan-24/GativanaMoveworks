import { buildPageMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";

export const metadata = buildPageMetadata({
  title: "Terms of Use",
  description: "Service scope, quote enquiry terms, and domestic road relocation boundaries.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 780 }}>
        <span className="eyebrow">Policy draft — review before launch</span>
        <h1 style={{ fontSize: "clamp(30px, 4vw, 44px)", marginBottom: 16 }}>
          Terms of use
        </h1>
        <div className="card" style={{ display: "grid", gap: 16, fontSize: 14 }}>
          <p>
            <strong>Enquiries are not bookings:</strong> Submitting a quote or contact form on{" "}
            {siteConfig.businessName} generates a reference ID for staff review. It does not
            confirm vehicle availability, final pricing, or a scheduled move.
          </p>
          <p>
            <strong>Domestic scope:</strong> Services listed cover domestic road relocation
            inside India only. International, ocean, and sea freight are not offered.
          </p>
          <p>
            <strong>Estimates:</strong> Any indicative estimate provided by staff or a future
            approved rate card is subject to route and access verification.
          </p>
          <p>
            <strong>Business details:</strong> Complete legal entity details, GST/registration
            numbers, and terms review prior to publishing to production.
          </p>
        </div>
      </div>
    </section>
  );
}
