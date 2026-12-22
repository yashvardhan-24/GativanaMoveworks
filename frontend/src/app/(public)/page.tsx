import Link from "next/link";
import { AboutVisual } from "@/components/AboutVisual";
import { ContactForm } from "@/components/ContactForm";
import { GalleryDepth } from "@/components/GalleryDepth";
import { JsonLd } from "@/components/JsonLd";
import { LocationChips } from "@/components/LocationChips";
import { MoveChecklist } from "@/components/MoveChecklist";
import { ProcessCards } from "@/components/ProcessCards";
import { QuoteForm } from "@/components/QuoteForm";
import { ServiceTabs } from "@/components/ServiceTabs";
import { TiltCard } from "@/components/TiltCard";
import { type ReviewItem, type ServiceItem } from "@/lib/api";
import { FALLBACK_SERVICES, FAQS } from "@/lib/data";
import { siteConfig } from "@/lib/site-config";

async function loadPublicServices(): Promise<ServiceItem[]> {
  try {
    const res = await fetch(`${siteConfig.apiBaseUrl}/api/services`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return FALLBACK_SERVICES;
    const items = (await res.json()) as ServiceItem[];
    return items.length > 0 ? items : FALLBACK_SERVICES;
  } catch {
    return FALLBACK_SERVICES;
  }
}

async function loadReviews(): Promise<ReviewItem[]> {
  try {
    const res = await fetch(`${siteConfig.apiBaseUrl}/api/reviews`, {
      next: { revalidate: 120 },
    });
    if (!res.ok) return [];
    return (await res.json()) as ReviewItem[];
  } catch {
    return [];
  }
}

const TRUST_ITEMS = [
  { icon: "⌂", title: "Household shifting", note: "Local & intercity moves" },
  { icon: "▤", title: "Office relocation", note: "Structured workspace moves" },
  { icon: "↗", title: "Bike transport", note: "Two-wheeler road routes" },
  { icon: "▣", title: "Warehouse storage", note: "Short & long-term options" },
];

const PRICE_ROWS = [
  { label: "Household shifting", sub: "1 RK – 4+ BHK" },
  { label: "Office relocation", sub: "Small & mid offices" },
  { label: "Bike transport", sub: "100cc – 350cc+" },
  { label: "Car transport", sub: "Hatchback / sedan / SUV" },
  { label: "Warehouse storage", sub: "Monthly by volume" },
];

const BRANCH_CARDS = [
  { tag: "01 · Household", text: "Local and intercity household moves across India." },
  { tag: "02 · Business", text: "Office relocation planning on domestic road routes." },
  { tag: "03 · Vehicles", text: "Two-wheeler and vehicle transport enquiries inside India." },
  { tag: "04 · Storage", text: "Short- and long-term storage aligned with move dates." },
];

export default async function HomePage() {
  const [services, reviews] = await Promise.all([loadPublicServices(), loadReviews()]);

  const baseUrl = siteConfig.siteUrl.replace(/\/$/, "");
  const organizationJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "MovingCompany",
    name: siteConfig.businessName,
    url: baseUrl,
    areaServed: { "@type": "Country", name: "India" },
    description:
      "Domestic road relocation enquiries across India for household shifting, office moves, two-wheeler transport, and storage.",
    ...(siteConfig.phone ? { telephone: siteConfig.phone } : {}),
    ...(siteConfig.email ? { email: siteConfig.email } : {}),
  };

  const websiteJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.businessName,
    url: baseUrl,
    inLanguage: "en-IN",
  };

  const faqJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  return (
    <>
      <JsonLd data={organizationJsonLd} />
      <JsonLd data={websiteJsonLd} />
      <JsonLd data={faqJsonLd} />
      {/* HERO */}
      <section className="hero kinetic-hero" id="home">
        <div className="hero-grid-dots" aria-hidden="true" />
        <div className="hero-orb hero-orb-1" aria-hidden="true" />
        <div className="hero-orb hero-orb-2" aria-hidden="true" />

        <div className="container hero-grid hero-inner-z">
          <div>
            <span className="eyebrow eyebrow-light">
              {siteConfig.businessName} · domestic road moves across India
            </span>
            <h1>
              <span className="kinetic-line">
                <span>Moving across India,</span>
              </span>
              <span className="kinetic-line">
                <span>
                  <em className="kinetic-em">made simpler.</em>
                </span>
              </span>
            </h1>
            <p className="hero-lede">
              Household, office and vehicle relocations on domestic road routes across India,
              with packing and storage support reviewed directly by staff.
            </p>
            <div className="hero-points">
              <span>Household &amp; office shifting</span>
              <span>Bike transport</span>
              <span>Storage options</span>
            </div>
            <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
              <Link href="/quote" className="button button-white">
                Open full quote form →
              </Link>
              <Link
                href="/#services"
                className="text-hover-sweep"
                style={{ color: "#ffd9c4", fontWeight: 700, fontSize: 14 }}
              >
                Explore services ↗
              </Link>
            </div>
          </div>

          <div id="quote">
            <QuoteForm services={services} compact />
          </div>
        </div>
      </section>

      {/* TRUST STRIP */}
      <section className="trust-strip" aria-label="Service overview">
        <div className="container trust-grid">
          {TRUST_ITEMS.map((item) => (
            <div key={item.title} className="trust-item" data-reveal="true">
              <span className="trust-icon" aria-hidden="true">
                {item.icon}
              </span>
              <div>
                <strong style={{ display: "block", fontSize: 13, color: "var(--navy)" }}>
                  {item.title}
                </strong>
                <small style={{ color: "var(--muted)", fontSize: 12 }}>{item.note}</small>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SERVICES */}
      <section className="section" id="services">
        <div className="container">
          <div className="section-heading" data-reveal="true">
            <div>
              <span className="eyebrow">Our moving services</span>
              <h2 className="heading-kinetic">
                Move, store,
                <br />
                <em>start fresh.</em>
              </h2>
            </div>
            <p>
              Explore household, office, bike transport and storage options. Only business-confirmed
              services are enabled for online enquiry.
            </p>
          </div>
          <ServiceTabs services={services} />
        </div>
      </section>

      {/* SIX-STEP PROCESS */}
      <section className="section section-navy" id="how-it-works">
        <div className="container">
          <div className="section-heading" data-reveal="true">
            <div>
              <span className="eyebrow eyebrow-light">Six-step workflow</span>
              <h2>
                From enquiry
                <br />
                to <em className="kinetic-em">settled.</em>
              </h2>
            </div>
            <p style={{ color: "#d3e0ea" }}>
              Every enquiry enters the staff review inbox with a reference ID. Final route
              availability and pricing are confirmed before any booking.
            </p>
          </div>
          <ProcessCards />
        </div>
      </section>

      {/* ABOUT / WHY US */}
      <section className="section" id="about">
        <div className="container grid-2" style={{ alignItems: "center", gap: 48 }}>
          <AboutVisual />
          <div data-reveal="true">
            <span className="eyebrow">About {siteConfig.businessName}</span>
            <h2 className="heading-kinetic" style={{ fontSize: "clamp(28px, 3.6vw, 44px)", marginBottom: 14 }}>
              Move with care,
              <br />
              <em>from state to state.</em>
            </h2>
            <p style={{ color: "var(--muted)", marginBottom: 20, fontSize: 15 }}>
              Plan domestic road relocations across India with one transparent enquiry workflow.
              Staff review route feasibility, packing scope, and access details before sending
              an immutable quote revision.
            </p>
            <div style={{ display: "grid", gap: 12, marginBottom: 22 }}>
              <div className="trust-item" style={{ border: "1px solid var(--line)" }}>
                <span className="trust-icon">✓</span>
                <div>
                  <strong style={{ display: "block", fontSize: 14, color: "var(--navy)" }}>
                    Domestic road coverage
                  </strong>
                  <small style={{ color: "var(--muted)" }}>
                    Household, office, vehicle and storage planning inside India.
                  </small>
                </div>
              </div>
              <div className="trust-item" style={{ border: "1px solid var(--line)" }}>
                <span className="trust-icon">✓</span>
                <div>
                  <strong style={{ display: "block", fontSize: 14, color: "var(--navy)" }}>
                    Private photo &amp; data handling
                  </strong>
                  <small style={{ color: "var(--muted)" }}>
                    Optional move photos are stored privately and never published without consent.
                  </small>
                </div>
              </div>
              <div className="trust-item" style={{ border: "1px solid var(--line)" }}>
                <span className="trust-icon">✓</span>
                <div>
                  <strong style={{ display: "block", fontSize: 14, color: "var(--navy)" }}>
                    Save route drafts safely
                  </strong>
                  <small style={{ color: "var(--muted)" }}>
                    Opt-in browser drafts expire automatically and skip sensitive contact info.
                  </small>
                </div>
              </div>
            </div>
            <Link
              href="/quote"
              className="text-hover-sweep"
              style={{ fontWeight: 700, color: "var(--navy)", fontSize: 15 }}
            >
              Start a domestic move enquiry ↗
            </Link>
          </div>
        </div>
      </section>

      {/* CHECKLIST */}
      <section className="section section-muted">
        <div className="container grid-2" style={{ alignItems: "center" }}>
          <div data-reveal="true">
            <span className="eyebrow">A little extra help</span>
            <h2 className="heading-kinetic" style={{ fontSize: "clamp(28px, 3.6vw, 42px)", marginBottom: 14 }}>
              Move-day prep,
              <br />
              <em>made easier.</em>
            </h2>
            <p style={{ color: "var(--muted)", marginBottom: 20 }}>
              Check things off as you prepare for moving day. Your progress saves automatically
              on this device.
            </p>
            <Link href="/quote" className="button button-primary">
              Request a quote →
            </Link>
          </div>
          <div data-reveal="true">
            <MoveChecklist />
          </div>
        </div>
      </section>

      {/* PRICING / QUOTE REQUESTS TABLE */}
      <section className="section" id="prices">
        <div className="container">
          <div className="section-heading" data-reveal="true">
            <div>
              <span className="eyebrow">Quote requests</span>
              <h2 className="heading-kinetic">
                Clear quote
                <br />
                <em>for your route.</em>
              </h2>
            </div>
            <p>
              Pricing varies by distance, volume, packing, access, and service type. No numeric
              estimates are invented until an approved business rate card is activated.
            </p>
          </div>
          <div className="table-wrap" data-reveal="true">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Service type</th>
                  <th>Basic</th>
                  <th>Standard</th>
                  <th>Premium</th>
                </tr>
              </thead>
              <tbody>
                {PRICE_ROWS.map((row) => (
                  <tr key={row.label}>
                    <td>
                      <strong style={{ color: "var(--navy)" }}>{row.label}</strong>
                      <div style={{ fontSize: 12, color: "var(--muted)" }}>{row.sub}</div>
                    </td>
                    <td>Request a quote</td>
                    <td>Request a quote</td>
                    <td>Request a quote</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* LOCATIONS */}
      <section className="section section-muted" id="locations">
        <div className="container">
          <div className="section-heading" data-reveal="true">
            <div>
              <span className="eyebrow">India-wide service locations</span>
              <h2 className="heading-kinetic">
                One country,
                <br />
                <em>everywhere you move.</em>
              </h2>
            </div>
            <p>
              Click any city chip to open the quote form with that destination prefilled. Final
              route availability is confirmed during quote review.
            </p>
          </div>
          <LocationChips />
          <div className="grid-2" style={{ marginTop: 22 }}>
            {BRANCH_CARDS.map((branch) => (
              <TiltCard
                key={branch.tag}
                hoverTitle="Service Coverage"
                hoverText="Domestic road routes only — confirmed directly by staff for your dates."
                maxTilt={5}
              >
                <span className="eyebrow" style={{ marginBottom: 6 }}>
                  {branch.tag}
                </span>
                <p style={{ color: "var(--ink)", fontSize: 14 }}>{branch.text}</p>
              </TiltCard>
            ))}
          </div>
        </div>
      </section>

      {/* GALLERY WITH Z-AXIS DEPTH SCROLL */}
      <section className="section" id="gallery">
        <div className="container">
          <div className="section-heading" data-reveal="true">
            <div>
              <span className="eyebrow">Visual guide</span>
              <h2 className="heading-kinetic">
                Moving moments,
                <br />
                <em>in 3D depth.</em>
              </h2>
            </div>
            <p>
              Scroll through the cards for Z-axis depth motion, hover any card for extra info,
              and click to open the interactive lightbox. Concept cards shown until licensed
              photos are approved.
            </p>
          </div>
          <GalleryDepth />
        </div>
      </section>

      {/* REVIEWS */}
      <section className="section section-muted" id="reviews">
        <div className="container grid-2" style={{ alignItems: "start" }}>
          <div data-reveal="true">
            <span className="eyebrow">Customer voices</span>
            <h2 className="heading-kinetic" style={{ fontSize: "clamp(28px, 3.6vw, 42px)", marginBottom: 12 }}>
              Moving is personal.
              <br />
              <em>So is feedback.</em>
            </h2>
            <p style={{ color: "var(--muted)", marginBottom: 18 }}>
              Unverified ratings and placeholder testimonials are intentionally excluded. Only
              moderated customer feedback with explicit consent appears here.
            </p>
            <Link
              href="/reviews"
              className="text-hover-sweep"
              style={{ fontWeight: 700, color: "var(--navy)" }}
            >
              Visit reviews page ↗
            </Link>
          </div>

          {reviews.length === 0 ? (
            <TiltCard
              hoverTitle="Moderation Gate"
              hoverText="Public reviews stay hidden until verified consent and staff approval."
              maxTilt={6}
            >
              <span className="eyebrow" style={{ marginBottom: 6 }}>
                Verified feedback
              </span>
              <h3 style={{ fontSize: 20, marginBottom: 8 }}>Reviews will appear here</h3>
              <p style={{ color: "var(--muted)", fontSize: 14 }}>
                No public reviews are published yet. Once customers submit feedback with consent
                and staff approve it, testimonials render automatically.
              </p>
            </TiltCard>
          ) : (
            <div style={{ display: "grid", gap: 12 }}>
              {reviews.slice(0, 3).map((review) => (
                <TiltCard key={review.id} maxTilt={5}>
                  <span className="badge badge-accepted">{review.rating} / 5</span>
                  <p style={{ marginBlock: 10, fontSize: 14 }}>{review.body}</p>
                  <strong style={{ fontSize: 13 }}>{review.display_name}</strong>
                </TiltCard>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CONTACT */}
      <section className="section" id="contact">
        <div className="container grid-2" style={{ alignItems: "start" }}>
          <div data-reveal="true">
            <span className="eyebrow">{siteConfig.businessName} contact</span>
            <h2 className="heading-kinetic" style={{ fontSize: "clamp(28px, 3.6vw, 42px)", marginBottom: 12 }}>
              Move anywhere
              <br />
              <em>within India.</em>
            </h2>
            <p style={{ color: "var(--muted)", marginBottom: 20 }}>
              Send a message straight to the staff inbox via our FastAPI backend, or review our
              service coverage below.
            </p>
            <TiltCard
              hoverTitle="Staff Inbox Routing"
              hoverText="Messages create a tracked enquiry with a reference number and outbox alert."
              maxTilt={5}
            >
              <div style={{ display: "grid", gap: 14, fontSize: 14 }}>
                <div>
                  <small style={{ color: "var(--muted)", fontWeight: 700, display: "block" }}>
                    Business phone
                  </small>
                  <strong>{siteConfig.phone || "Add verified phone before launch"}</strong>
                </div>
                <div>
                  <small style={{ color: "var(--muted)", fontWeight: 700, display: "block" }}>
                    Business email
                  </small>
                  <strong>{siteConfig.email || "Add verified email before launch"}</strong>
                </div>
                <div>
                  <small style={{ color: "var(--muted)", fontWeight: 700, display: "block" }}>
                    Service area
                  </small>
                  <strong>Domestic road relocation throughout India</strong>
                </div>
              </div>
            </TiltCard>
          </div>
          <div data-reveal="true">
            <ContactForm />
          </div>
        </div>
      </section>

      {/* FAQS */}
      <section className="section section-muted" id="faq">
        <div className="container grid-2" style={{ alignItems: "start" }}>
          <div data-reveal="true">
            <span className="eyebrow">Moving FAQs</span>
            <h2 className="heading-kinetic" style={{ fontSize: "clamp(28px, 3.6vw, 42px)", marginBottom: 12 }}>
              Questions?
              <br />
              <em>Start here.</em>
            </h2>
            <p style={{ color: "var(--muted)", marginBottom: 18 }}>
              Straightforward answers about domestic road moving, drafts, quotes, and privacy.
            </p>
            <Link
              href="/#contact"
              className="text-hover-sweep"
              style={{ fontWeight: 700, color: "var(--navy)" }}
            >
              Ask our team ↗
            </Link>
          </div>
          <div className="faq-list" data-reveal="true">
            {FAQS.map((item, idx) => (
              <details key={item.q} className="faq-item" open={idx === 0}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="final-cta-band">
        <span className="cta-sparkle" style={{ right: "22%", top: -18 }} aria-hidden="true">
          ✦
        </span>
        <span className="cta-sparkle" style={{ right: "6%", bottom: -26, fontSize: 64 }} aria-hidden="true">
          ✧
        </span>
        <div
          className="container"
          style={{
            position: "relative",
            zIndex: 2,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 24,
            flexWrap: "wrap",
          }}
        >
          <div>
            <span className="eyebrow eyebrow-light">Ready to plan?</span>
            <h2>
              Plan your move.
              <br />
              Get a real reference.
            </h2>
          </div>
          <div style={{ display: "grid", gap: 8 }}>
            <Link href="/quote" className="button button-white">
              Request a free quote →
            </Link>
            <small style={{ color: "rgba(255,255,255,0.88)", fontSize: 12 }}>
              Enquiries go directly to the staff inbox for review.
            </small>
          </div>
        </div>
      </section>
    </>
  );
}
