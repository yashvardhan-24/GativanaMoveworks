"use client";

import { useRef } from "react";

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  hoverTitle?: string;
  hoverText?: string;
  hoverPlacement?: "below" | "overlay";
  maxTilt?: number;
  dataReveal?: boolean;
}

export function TiltCard({
  children,
  className = "",
  style,
  hoverTitle,
  hoverText,
  hoverPlacement = "below",
  maxTilt = 8,
  dataReveal = true,
}: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);

  function handleMove(event: React.MouseEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const rect = el.getBoundingClientRect();
    const px = (event.clientX - rect.left) / Math.max(1, rect.width);
    const py = (event.clientY - rect.top) / Math.max(1, rect.height);
    const rx = (0.5 - py) * maxTilt * 2;
    const ry = (px - 0.5) * maxTilt * 2;

    el.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
    el.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
    el.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
    el.style.setProperty("--tz", "12px");
  }

  function handleLeave() {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--tz", "0px");
  }

  return (
    <div
      ref={ref}
      className={`card tilt-card ${className}`.trim()}
      style={style}
      data-reveal={dataReveal ? "true" : undefined}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
    >
      <div className="tilt-card-inner">{children}</div>
      {hoverText && hoverPlacement === "below" && (
        <div className="hover-info-below" aria-hidden="true">
          <div className="hover-info-below-inner">
            {hoverTitle && <strong>{hoverTitle}</strong>}
            <span>{hoverText}</span>
          </div>
        </div>
      )}
      {hoverText && hoverPlacement === "overlay" && (
        <div className="hover-info-panel" aria-hidden="true">
          {hoverTitle && <strong>{hoverTitle}</strong>}
          <span>{hoverText}</span>
        </div>
      )}
    </div>
  );
}
