import { type ReviewItem } from "@/lib/api";
import { buildPageMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";

export const metadata = buildPageMetadata({
  title: "Customer Reviews",
  description:
    "Verified, consent-approved customer feedback for domestic road relocation services across India.",
  path: "/reviews",
});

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

export default async function ReviewsPage() {
  const reviews = await loadReviews();

  return (
    <section className="section">
      <div className="container">
        <span className="eyebrow">Moderated feedback</span>
        <h1 style={{ fontSize: "clamp(30px, 4vw, 44px)", marginBottom: 12 }}>
          Customer reviews
        </h1>
        <p style={{ color: "var(--muted)", maxWidth: 620, marginBottom: 28 }}>
          Only verified customer reviews with explicit publication consent and staff moderation
          appear on this page.
        </p>

        {reviews.length === 0 ? (
          <div className="card">
            <h2 style={{ fontSize: 20, marginBottom: 8 }}>No published reviews yet</h2>
            <p style={{ color: "var(--muted)", fontSize: 14 }}>
              Placeholder ratings and unverified testimonials are intentionally excluded. Approved
              customer feedback will appear here after launch.
            </p>
          </div>
        ) : (
          <div className="grid-3">
            {reviews.map((review) => (
              <article key={review.id} className="card">
                <span className="badge badge-accepted">{review.rating} / 5</span>
                <p style={{ marginBlock: 12, fontSize: 14 }}>{review.body}</p>
                <strong style={{ fontSize: 13, color: "var(--navy)" }}>
                  {review.display_name}
                </strong>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
