import Link from "next/link";

export function FloatingContact() {
  return (
    <div className="floating-dock" aria-label="Quick actions">
      <Link href="/#contact" aria-label="Jump to contact section">
        <span aria-hidden="true">☎</span>
        <span>Contact</span>
      </Link>
      <Link href="/#quote" aria-label="Jump to quote form">
        <span aria-hidden="true">↗</span>
        <span>Get a Quote</span>
      </Link>
    </div>
  );
}
