import { buildPageMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";

export const metadata = buildPageMetadata({
  title: "Privacy & Data Retention",
  description: "How enquiry contact details, optional photos, and browser drafts are handled and retained.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 780 }}>
        <span className="eyebrow">Policy draft — review before launch</span>
        <h1 style={{ fontSize: "clamp(30px, 4vw, 44px)", marginBottom: 16 }}>
          Privacy &amp; retention notice
        </h1>
        <div className="card" style={{ display: "grid", gap: 16, fontSize: 14 }}>
          <p>
            <strong>Purpose:</strong> Contact details, route information, and optional photos
            submitted to {siteConfig.businessName} are used solely to review service availability
            and prepare a relocation quote.
          </p>
          <p>
            <strong>Retention:</strong> Enquiry records and privately stored photos are retained
            for up to {siteConfig.retentionDays} days by default unless extended for an active
            move or legal obligation.
          </p>
          <p>
            <strong>Device drafts:</strong> Saving a draft on the quote form is optional and
            stores only route/service preferences locally for 14 days without phone numbers,
            emails, or uploaded files.
          </p>
          <p>
            <strong>Access &amp; deletion:</strong> Obtain formal legal review and add the
            approved privacy contact email here before production launch.
          </p>
        </div>
      </div>
    </section>
  );
}
