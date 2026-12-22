import { ContactForm } from "@/components/ContactForm";
import { buildPageMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";

export const metadata = buildPageMetadata({
  title: "Contact Our Team",
  description:
    "Send a relocation enquiry or reach Gativana MoveWorks regarding domestic road moving services across India.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <section className="section section-muted">
      <div className="container grid-2" style={{ alignItems: "start" }}>
        <div>
          <span className="eyebrow">Contact</span>
          <h1 style={{ fontSize: "clamp(30px, 4vw, 44px)", marginBottom: 14 }}>
            Move anywhere
            <br />
            <em>within India.</em>
          </h1>
          <p style={{ color: "var(--muted)", marginBottom: 24 }}>
            Send a question straight to the staff inbox using the form, or use the verified
            business contact details once configured before launch.
          </p>
          <div className="card" style={{ display: "grid", gap: 14 }}>
            <div>
              <small style={{ color: "var(--muted)", fontWeight: 700, display: "block" }}>
                Business phone
              </small>
              {siteConfig.phone ? (
                <a href={`tel:${siteConfig.phone}`} style={{ fontWeight: 700 }}>
                  {siteConfig.phone}
                </a>
              ) : (
                <span>To be configured before launch</span>
              )}
            </div>
            <div>
              <small style={{ color: "var(--muted)", fontWeight: 700, display: "block" }}>
                Business email
              </small>
              {siteConfig.email ? (
                <a href={`mailto:${siteConfig.email}`} style={{ fontWeight: 700 }}>
                  {siteConfig.email}
                </a>
              ) : (
                <span>To be configured before launch</span>
              )}
            </div>
            <div>
              <small style={{ color: "var(--muted)", fontWeight: 700, display: "block" }}>
                Service coverage
              </small>
              <span>{siteConfig.address}</span>
            </div>
          </div>
        </div>
        <ContactForm />
      </div>
    </section>
  );
}
