function resolveSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) return `https://${vercelProd.replace(/^https?:\/\//, "").replace(/\/$/, "")}`;
  return "http://localhost:3000";
}

export const siteConfig = {
  businessName: process.env.NEXT_PUBLIC_BUSINESS_NAME || "Gativana MoveWorks",
  siteUrl: resolveSiteUrl(),
  apiBaseUrl: (process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000").replace(/\/$/, ""),
  phone: process.env.NEXT_PUBLIC_BUSINESS_PHONE?.trim() || "+91 8299716969",
  email: process.env.NEXT_PUBLIC_BUSINESS_EMAIL?.trim() || "promrudester24@gmail.com",
  address:
    process.env.NEXT_PUBLIC_BUSINESS_ADDRESS?.trim() ||
    "Kannauj, Uttar Pradesh — domestic road relocation across India.",
  turnstileSiteKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || "",
  authMode: process.env.NEXT_PUBLIC_AUTH_MODE === "supabase" ? "supabase" : "local",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "",
  consentVersion: "v1",
  retentionDays: 90,
};
