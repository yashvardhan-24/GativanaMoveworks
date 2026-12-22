import { JsonLd } from "@/components/JsonLd";
import { LocationChips } from "@/components/LocationChips";
import { buildPageMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";

export const metadata = buildPageMetadata({
  title: "Locations & Domestic Routes Across India",
  description:
    "Explore 42+ Indian cities across North, West, Central, South, East, and North East India for domestic road relocation quotes.",
  path: "/locations",
  keywords: ["movers locations India", "intercity road relocation cities", "pan India shifting"],
});

export default function LocationsPage() {
  const baseUrl = siteConfig.siteUrl.replace(/\/$/, "");
  return (
    <section className="section">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: `${baseUrl}/` },
            { "@type": "ListItem", position: 2, name: "Locations", item: `${baseUrl}/locations` },
          ],
        }}
      />
      <div className="container">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Domestic road coverage</span>
            <h1>
              Cities &amp; routes
              <br />
              <em>across India.</em>
            </h1>
          </div>
          <p>
            Select any city below to open the quote form with your destination preselected.
            Serviceability is confirmed during quote review.
          </p>
        </div>
        <LocationChips />
      </div>
    </section>
  );
}
