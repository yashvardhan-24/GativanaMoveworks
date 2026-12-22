import type { MetadataRoute } from "next";
import { FALLBACK_SERVICES } from "@/lib/data";
import { siteConfig } from "@/lib/site-config";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteConfig.siteUrl.replace(/\/$/, "");
  const now = new Date();

  const staticRoutes: Array<{ path: string; priority: number; freq: "daily" | "weekly" | "monthly" }> = [
    { path: "", priority: 1.0, freq: "weekly" },
    { path: "/quote", priority: 0.9, freq: "weekly" },
    { path: "/locations", priority: 0.8, freq: "weekly" },
    { path: "/contact", priority: 0.8, freq: "monthly" },
    { path: "/reviews", priority: 0.7, freq: "weekly" },
    { path: "/privacy", priority: 0.3, freq: "monthly" },
    { path: "/terms", priority: 0.3, freq: "monthly" },
  ];

  const serviceRoutes = FALLBACK_SERVICES.map((s) => ({
    url: `${base}/services/${s.slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.85,
  }));

  return [
    ...staticRoutes.map((route) => ({
      url: `${base}${route.path}`,
      lastModified: now,
      changeFrequency: route.freq,
      priority: route.priority,
    })),
    ...serviceRoutes,
  ];
}
