"use client";

import { useState } from "react";
import Link from "next/link";
import type { ServiceItem } from "@/lib/api";
import { TiltCard } from "./TiltCard";

const SCENE_META: Record<string, { glyph: string; sceneClass: string; hoverNote: string }> = {
  household: {
    glyph: "🏠",
    sceneClass: "service-scene-house",
    hoverNote: "1 RK to 4+ BHK packing, loading, domestic road transit & unloading.",
  },
  office: {
    glyph: "🏢",
    sceneClass: "service-scene-office",
    hoverNote: "Structured relocation for desks, IT hardware, and office records.",
  },
  bike: {
    glyph: "🏍️",
    sceneClass: "service-scene-bike",
    hoverNote: "Two-wheeler protective packing and intercity road movement.",
  },
  car: {
    glyph: "🚗",
    sceneClass: "service-scene-office",
    hoverNote: "Domestic road carrier enquiries confirmed manually by staff.",
  },
  warehouse: {
    glyph: "📦",
    sceneClass: "service-scene-warehouse",
    hoverNote: "Short- and long-term storage separated by duration and volume.",
  },
  "all-india-storage": {
    glyph: "🗺️",
    sceneClass: "service-scene-all-india-storage",
    hoverNote: "Interstate storage coordinated alongside domestic move timelines.",
  },
};

export function ServiceTabs({ services }: { services: ServiceItem[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const current = services[activeIndex] || services[0];
  if (!current) return null;

  const meta = SCENE_META[current.slug] || SCENE_META.household;

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const last = services.length - 1;
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? last
          : event.key === "ArrowRight"
            ? (activeIndex + 1) % services.length
            : (activeIndex + services.length - 1) % services.length;
    setActiveIndex(next);
    document.getElementById(`service-tab-${services[next].slug}`)?.focus();
  }

  return (
    <div>
      <div
        className="service-tabs"
        role="tablist"
        aria-label="Moving services"
        onKeyDown={onKeyDown}
      >
        {services.map((service, idx) => (
          <button
            key={service.slug}
            id={`service-tab-${service.slug}`}
            type="button"
            role="tab"
            aria-selected={idx === activeIndex}
            aria-controls={`service-panel-${service.slug}`}
            tabIndex={idx === activeIndex ? 0 : -1}
            className="service-tab"
            onClick={() => setActiveIndex(idx)}
          >
            {service.short_label}
          </button>
        ))}
      </div>

      <TiltCard maxTilt={5} dataReveal={false}>
        <article
          id={`service-panel-${current.slug}`}
          role="tabpanel"
          aria-labelledby={`service-tab-${current.slug}`}
          className="service-panel-layout"
        >
          <div className={`service-scene ${meta.sceneClass}`}>
            <span className="scene-ring" aria-hidden="true" />
            <span className="scene-glyph" aria-hidden="true">
              {meta.glyph}
            </span>
            <span className="scene-tag">0{activeIndex + 1} · India Road</span>
            <div className="hover-info-panel scene-hover-info" aria-hidden="true">
              <strong>{current.short_label}</strong>
              <span>{meta.hoverNote}</span>
            </div>
          </div>

          <div>
            <span className="eyebrow" style={{ marginBottom: 8 }}>
              Domestic road service
            </span>
            <h3 className="heading-kinetic" style={{ fontSize: 28, marginBottom: 10 }}>
              {current.name}
            </h3>
            <p style={{ color: "var(--muted)", fontSize: 15, marginBottom: 18 }}>
              {current.description}
            </p>
            <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
              <Link
                href={`/quote?service=${encodeURIComponent(current.slug)}`}
                className="button button-primary button-sm"
              >
                Add to enquiry →
              </Link>
              <Link
                href={`/services/${current.slug}`}
                className="text-hover-sweep"
                style={{ fontWeight: 700, fontSize: 14, color: "var(--navy)" }}
              >
                View full service details ↗
              </Link>
            </div>
          </div>
        </article>
      </TiltCard>
    </div>
  );
}
