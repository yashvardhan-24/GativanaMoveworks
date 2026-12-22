import Link from "next/link";
import { siteConfig } from "@/lib/site-config";

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <strong style={{ fontSize: 16, letterSpacing: "0.05em", color: "#fff" }}>
            {siteConfig.businessName}
          </strong>
          <p style={{ marginTop: 10, fontSize: 13, color: "#c2d1de", maxWidth: 360 }}>
            Domestic road relocation enquiries across India. No international, ocean, or sea freight.
          </p>
        </div>
        <div>
          <h3>Explore</h3>
          <div className="footer-links">
            <Link href="/#services">Moving services</Link>
            <Link href="/locations">Locations &amp; routes</Link>
            <Link href="/quote">Request a quote</Link>
            <Link href="/reviews">Customer reviews</Link>
            <Link href="/contact">Contact</Link>
          </div>
        </div>
        <div>
          <h3>Contact &amp; Policies</h3>
          <div className="footer-links">
            <span>{siteConfig.phone || "Phone: confirm before launch"}</span>
            <span>{siteConfig.email || "Email: confirm before launch"}</span>
            <Link href="/privacy">Privacy &amp; retention</Link>
            <Link href="/terms">Terms of use</Link>
            <Link href="/admin/login">Staff sign in</Link>
          </div>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>
          © {year} {siteConfig.businessName}. Domestic road moves within India.
        </span>
        <span>Enquiries are reviewed by staff; submissions do not confirm a booking.</span>
      </div>
    </footer>
  );
}
