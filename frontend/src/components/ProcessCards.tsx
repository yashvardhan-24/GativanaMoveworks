"use client";

import { useRef } from "react";
import { PROCESS_STEPS } from "@/lib/data";

const STEP_STATUS = [
  "Instant reference ID",
  "Route & access check",
  "Staff-confirmed revision",
  "Labelled packing plan",
  "Domestic road transit",
  "Delivery & review gate",
];

export function ProcessCards() {
  const gridRef = useRef<HTMLDivElement>(null);

  function handleMove(event: React.MouseEvent<HTMLElement>) {
    const card = event.currentTarget;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = card.getBoundingClientRect();
    const px = (event.clientX - rect.left) / Math.max(1, rect.width);
    const py = (event.clientY - rect.top) / Math.max(1, rect.height);
    const rx = (0.5 - py) * 14;
    const ry = (px - 0.5) * 14;

    card.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
    card.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
    card.style.setProperty("--prx", `${rx.toFixed(2)}deg`);
    card.style.setProperty("--pry", `${ry.toFixed(2)}deg`);
  }

  function handleLeave(event: React.MouseEvent<HTMLElement>) {
    const card = event.currentTarget;
    card.style.setProperty("--prx", "0deg");
    card.style.setProperty("--pry", "0deg");
  }

  return (
    <div ref={gridRef} className="process-3d-wrap">
      <div className="process-beam" aria-hidden="true">
        <span />
      </div>
      <div className="steps-grid">
        {PROCESS_STEPS.map((step, idx) => (
          <article
            key={step.index}
            className="process-3d-card"
            data-reveal="true"
            style={{ "--step-delay": `${idx * 90}ms` } as React.CSSProperties}
            onMouseMove={handleMove}
            onMouseLeave={handleLeave}
          >
            <div className="process-card-top">
              <div className="process-orb">
                <span className="process-orb-ring" aria-hidden="true" />
                <strong>{step.index}</strong>
              </div>
              <span className="process-step-arrow" aria-hidden="true">
                ↗
              </span>
            </div>
            <h3>{step.title}</h3>
            <p>{step.body}</p>
            <div className="process-status-bar">
              <span className="process-pulse-dot" aria-hidden="true" />
              <span>{STEP_STATUS[idx] || "Confirmed by staff"}</span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
