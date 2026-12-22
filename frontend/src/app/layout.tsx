import type { Metadata, Viewport } from "next";
import { DM_Sans, Manrope } from "next/font/google";
import { siteConfig } from "@/lib/site-config";
import "@/styles/tokens.css";
import "@/styles/globals.css";
import "@/styles/motion.css";
import "@/styles/gallery3d.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-manrope",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#e95b22",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.siteUrl),
  title: {
    default: `${siteConfig.businessName} | Pan-India Domestic Road Relocation`,
    template: `%s | ${siteConfig.businessName}`,
  },
  description:
    "Request staff-reviewed domestic road relocation quotes across India for household shifting, office moves, two-wheeler transport, and storage.",
  keywords: [
    "packers and movers India",
    "domestic road relocation India",
    "household shifting India",
    "office relocation India",
    "bike transport India",
    "warehouse storage India",
    "intercity moving quote",
  ],
  applicationName: siteConfig.businessName,
  verification: {
    google: "lVsG242OIHJG0etFELg3TpRU6gbUxTz6_n6Ko6k1BG8",
  },
  alternates: {
    canonical: siteConfig.siteUrl,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: siteConfig.businessName,
    title: `${siteConfig.businessName} | Pan-India Domestic Road Relocation`,
    description:
      "Household shifting, office relocation, bike transport, and storage enquiries across India.",
    url: siteConfig.siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.businessName} | Pan-India Domestic Road Relocation`,
    description:
      "Domestic road relocation enquiries across India with fast reference generation and staff review.",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${dmSans.variable} ${manrope.variable}`}>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
