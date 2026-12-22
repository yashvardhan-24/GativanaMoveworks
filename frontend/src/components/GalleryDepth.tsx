"use client";

import { useEffect, useRef, useState } from "react";
import { GalleryDiorama } from "./GalleryDiorama";

interface GalleryItem {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  detail: string;
}

const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: "house",
    tag: "01 / Household",
    title: "Careful room-by-room packing",
    subtitle: "1 RK to 4+ BHK homes",
    detail: "Fragile-safe labeling, essentials box separation, and organized room unloading.",
  },
  {
    id: "office",
    tag: "02 / Office",
    title: "Structured workspace moves",
    subtitle: "Desks, IT & archives",
    detail: "Phased move planning designed to reduce downtime across teams and equipment.",
  },
  {
    id: "bike",
    tag: "03 / Bike Transport",
    title: "Two-wheeler relocation",
    subtitle: "Intercity road moves",
    detail: "Protective wrapping and dedicated road transport enquiries across India.",
  },
  {
    id: "storage",
    tag: "04 / Storage",
    title: "Room for the in-between",
    subtitle: "Short- & long-term",
    detail: "Flexible storage options priced separately by volume and duration after review.",
  },
  {
    id: "route",
    tag: "05 / All-India",
    title: "Pan-India domestic routes",
    subtitle: "State-to-state road links",
    detail: "Origin-to-destination route planning strictly within India (no sea/overseas freight).",
  },
  {
    id: "warehouse",
    tag: "06 / Warehouse",
    title: "Timeline-matched storage",
    subtitle: "Between move dates",
    detail: "Hold belongings safely until your destination home or office is ready.",
  },
];

export function GalleryDepth() {
  const shellRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<HTMLDivElement>(null);
  const tunnelRef = useRef<HTMLDivElement>(null);
  const pointerStartX = useRef<number | null>(null);

  const [mode, setMode] = useState<"stage" | "tunnel">("stage");
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [scrollShift, setScrollShift] = useState(0);

  const count = GALLERY_ITEMS.length;

  function step(delta: number) {
    setActiveIndex((prev) => (prev + delta + count) % count);
  }

  // Smooth scroll-linked camera shift & tunnel depth
  useEffect(() => {
    const shell = shellRef.current;
    if (!shell) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const rect = shell.getBoundingClientRect();
        const vh = window.innerHeight || 1;
        const norm = Math.max(-1.2, Math.min(1.2, (rect.top + rect.height / 2 - vh / 2) / vh));
        setScrollShift(norm);

        if (tunnelRef.current) {
          tunnelRef.current.querySelectorAll<HTMLElement>("[data-tunnel-card]").forEach((el, i) => {
            const col = i % 3;
            const side = col === 0 ? 12 : col === 2 ? -12 : 0;
            const z = -Math.abs(norm) * (col === 1 ? 190 : 120);
            const y = norm * (col === 1 ? 30 : 52);
            el.style.setProperty("--tz", `${z.toFixed(1)}px`);
            el.style.setProperty("--ty", `${y.toFixed(1)}px`);
            el.style.setProperty("--trx", `${(norm * 14).toFixed(2)}deg`);
            el.style.setProperty("--try", `${(side * norm).toFixed(2)}deg`);
          });
        }
      });
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [mode]);

  // Keyboard nav for lightbox
  useEffect(() => {
    if (selectedIndex === null) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setSelectedIndex(null);
      if (e.key === "ArrowRight") setSelectedIndex((prev) => (prev === null ? null : (prev + 1) % count));
      if (e.key === "ArrowLeft")
        setSelectedIndex((prev) => (prev === null ? null : (prev + count - 1) % count));
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedIndex, count]);

  function handleCameraMove(event: React.MouseEvent<HTMLDivElement>) {
    const cam = cameraRef.current;
    if (!cam || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = cam.getBoundingClientRect();
    const px = (event.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const py = (event.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    cam.style.setProperty("--cam-ry", `${(px * 12).toFixed(2)}deg`);
    cam.style.setProperty("--cam-rx", `${(-py * 8).toFixed(2)}deg`);
  }

  function handleCameraLeave() {
    const cam = cameraRef.current;
    if (!cam) return;
    cam.style.setProperty("--cam-ry", "0deg");
    cam.style.setProperty("--cam-rx", "0deg");
  }

  function signedOffset(idx: number): number {
    let diff = idx - activeIndex;
    if (diff > count / 2) diff -= count;
    if (diff < -count / 2) diff += count;
    return diff;
  }

  const lightboxItem = selectedIndex !== null ? GALLERY_ITEMS[selectedIndex] : null;

  return (
    <>
      <div ref={shellRef} className="gallery3d-shell">
        <div className="gallery3d-floor" aria-hidden="true" />

        <div className="gallery3d-toolbar">
          <div style={{ fontSize: 12, color: "#c9dceb", fontWeight: 600 }}>
            {mode === "stage"
              ? "Move cursor to tilt camera · Drag or click side cards · Click center to expand"
              : "Scroll to glide through 3D depth · Hover cards to bring forward"}
          </div>
          <div className="gallery3d-toggle" role="group" aria-label="Gallery 3D view mode">
            <button
              type="button"
              aria-pressed={mode === "stage"}
              onClick={() => setMode("stage")}
            >
              3D Carousel Stage
            </button>
            <button
              type="button"
              aria-pressed={mode === "tunnel"}
              onClick={() => setMode("tunnel")}
            >
              3D Depth Grid
            </button>
          </div>
        </div>

        {mode === "stage" ? (
          <>
            <div
              className="gallery3d-stage"
              onMouseMove={handleCameraMove}
              onMouseLeave={handleCameraLeave}
              onPointerDown={(e) => {
                pointerStartX.current = e.clientX;
              }}
              onPointerUp={(e) => {
                if (pointerStartX.current === null) return;
                const dx = e.clientX - pointerStartX.current;
                pointerStartX.current = null;
                if (dx > 48) step(-1);
                if (dx < -48) step(1);
              }}
            >
              <div ref={cameraRef} className="gallery3d-camera">
                {GALLERY_ITEMS.map((item, idx) => {
                  const offset = signedOffset(idx);
                  const abs = Math.abs(offset);
                  const isActive = offset === 0;

                  const tx = offset * 255;
                  const tz = isActive
                    ? 140 - Math.abs(scrollShift) * 45
                    : -120 * abs - 40;
                  const ry = offset * -38 + scrollShift * (offset === 0 ? 4 : -6);
                  const rx = scrollShift * 9 * (isActive ? 1 : 0.45);
                  const scale = isActive ? 1.05 : Math.max(0.68, 0.9 - abs * 0.12);
                  const opacity = abs > 2 ? 0 : isActive ? 1 : abs === 1 ? 0.84 : 0.45;
                  const blur = isActive ? 0 : abs === 1 ? 0.6 : 2.5;
                  const zIndex = 10 - abs;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`g3d-card${isActive ? " g3d-card-active" : ""}`}
                      style={{
                        transform: `translate3d(${tx}px, 0px, ${tz.toFixed(1)}px) rotateY(${ry.toFixed(1)}deg) rotateX(${rx.toFixed(1)}deg) scale(${scale.toFixed(2)})`,
                        opacity,
                        filter: blur > 0 ? `blur(${blur}px) brightness(0.84)` : "none",
                        zIndex,
                        pointerEvents: abs > 2 ? "none" : "auto",
                      }}
                      onClick={() => (isActive ? setSelectedIndex(idx) : setActiveIndex(idx))}
                      aria-label={
                        isActive ? `Expand ${item.title}` : `Bring ${item.title} to front`
                      }
                    >
                      <div className="g3d-card-surface">
                        <div className="g3d-card-glare" aria-hidden="true" />
                        <GalleryDiorama id={item.id} />
                        <div className="g3d-body">
                          <small>{item.tag}</small>
                          <strong>{item.title}</strong>
                          <p>{item.subtitle}</p>
                          <div className="g3d-hover-bar">
                            <span>Click to inspect in full view</span>
                            <span aria-hidden="true">↗</span>
                          </div>
                        </div>
                      </div>
                      <div className="g3d-shadow-floor" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="gallery3d-controls">
              <button
                type="button"
                className="g3d-arrow"
                aria-label="Previous 3D card"
                onClick={() => step(-1)}
              >
                ←
              </button>
              <div className="g3d-dots" role="tablist" aria-label="Select 3D gallery card">
                {GALLERY_ITEMS.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === activeIndex}
                    aria-label={item.title}
                    className="g3d-dot"
                    onClick={() => setActiveIndex(idx)}
                  />
                ))}
              </div>
              <button
                type="button"
                className="g3d-arrow"
                aria-label="Next 3D card"
                onClick={() => step(1)}
              >
                →
              </button>
            </div>
          </>
        ) : (
          <div ref={tunnelRef} className="gallery3d-tunnel-grid">
            {GALLERY_ITEMS.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                data-tunnel-card="true"
                className="g3d-tunnel-card"
                onClick={() => setSelectedIndex(idx)}
                aria-label={`Expand ${item.title}`}
              >
                <GalleryDiorama id={item.id} />
                <div className="g3d-body">
                  <small>{item.tag}</small>
                  <strong>{item.title}</strong>
                  <p>{item.detail}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {lightboxItem && (
        <div
          className="lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
          onClick={() => setSelectedIndex(null)}
        >
          <div className="lightbox-panel" onClick={(e) => e.stopPropagation()}>
            <GalleryDiorama id={lightboxItem.id} />
            <div style={{ padding: 24 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "start",
                  gap: 12,
                }}
              >
                <div>
                  <span className="eyebrow" style={{ marginBottom: 6 }}>
                    {lightboxItem.tag} · Concept Guide
                  </span>
                  <h3 style={{ fontSize: 24 }}>{lightboxItem.title}</h3>
                </div>
                <button
                  type="button"
                  className="button button-outline button-sm"
                  onClick={() => setSelectedIndex(null)}
                >
                  Close ×
                </button>
              </div>
              <p style={{ color: "var(--muted)", marginTop: 12, fontSize: 14 }}>
                {lightboxItem.detail}
              </p>
              <p style={{ color: "var(--muted)", marginTop: 8, fontSize: 12 }}>
                Multi-layer vector concept card — replace with licensed photography before launch.
              </p>
              <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
                <button
                  type="button"
                  className="button button-outline button-sm"
                  onClick={() =>
                    setSelectedIndex((prev) =>
                      prev === null ? 0 : (prev + count - 1) % count
                    )
                  }
                >
                  ← Previous
                </button>
                <button
                  type="button"
                  className="button button-primary button-sm"
                  onClick={() =>
                    setSelectedIndex((prev) => (prev === null ? 0 : (prev + 1) % count))
                  }
                >
                  Next →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
