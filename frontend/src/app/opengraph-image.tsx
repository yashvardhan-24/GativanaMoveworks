import { ImageResponse } from "next/og";
import { siteConfig } from "@/lib/site-config";

export const runtime = "edge";
export const alt = `${siteConfig.businessName} — Domestic Road Relocation Across India`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          background: "linear-gradient(125deg, #102438 0%, #1d3c5a 58%, #0c1b2b 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
            fontSize: "24px",
            fontWeight: 700,
            letterSpacing: "0.14em",
            color: "#ff9c6e",
          }}
        >
          <span>●</span>
          <span>{siteConfig.businessName.toUpperCase()} · INDIA</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ fontSize: "72px", fontWeight: 800, lineHeight: 1.05 }}>
            Moving across India,
          </div>
          <div style={{ fontSize: "72px", fontWeight: 800, lineHeight: 1.05, color: "#ff8752" }}>
            made simpler.
          </div>
          <div style={{ fontSize: "28px", color: "#cfe0ee", maxWidth: "900px", marginTop: "8px" }}>
            Household shifting · Office relocation · Bike transport · Storage enquiries
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: "22px",
            color: "#b8cde0",
            borderTop: "2px solid rgba(255,255,255,0.16)",
            paddingTop: "24px",
          }}
        >
          <span>Domestic road relocation across India</span>
          <span style={{ color: "#ff9c6e", fontWeight: 700 }}>Request a free quote →</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
