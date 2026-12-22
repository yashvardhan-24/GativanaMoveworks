import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site-config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${siteConfig.businessName} — Domestic Road Relocation`,
    short_name: "Gativana",
    description:
      "Request domestic road relocation quotes across India for household shifting, office moves, bike transport and storage.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#e95b22",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
