"use client";

export function GalleryDiorama({ id }: { id: string }) {
  switch (id) {
    case "house":
      return (
        <div className="diorama diorama-house" aria-hidden="true">
          <div className="diorama-layer diorama-back">
            <div className="diorama-sun" />
            <div className="diorama-grid-floor" />
          </div>
          <div className="diorama-layer diorama-mid">
            <svg viewBox="0 0 280 180" className="diorama-svg">
              <polygon points="140,26 62,80 218,80" fill="#e95b22" />
              <rect x="76" y="80" width="128" height="76" rx="6" fill="#ffffff" />
              <rect x="122" y="108" width="36" height="48" rx="4" fill="#172f46" />
              <rect x="92" y="96" width="22" height="22" rx="4" fill="#8ad4be" />
              <rect x="166" y="96" width="22" height="22" rx="4" fill="#8ad4be" />
            </svg>
          </div>
          <div className="diorama-layer diorama-front">
            <div className="diorama-chip">ROOM-BY-ROOM</div>
            <div className="diorama-crate crate-a" />
            <div className="diorama-crate crate-b" />
          </div>
        </div>
      );

    case "office":
      return (
        <div className="diorama diorama-office" aria-hidden="true">
          <div className="diorama-layer diorama-back">
            <div className="diorama-orb orb-blue" />
            <div className="diorama-grid-floor" />
          </div>
          <div className="diorama-layer diorama-mid">
            <svg viewBox="0 0 280 180" className="diorama-svg">
              <rect x="78" y="24" width="76" height="132" rx="8" fill="#1d3c5a" />
              <rect x="148" y="56" width="58" height="100" rx="8" fill="#2e5f89" />
              {[42, 64, 86, 108].map((y) => (
                <g key={y}>
                  <rect x="92" y={y} width="16" height="12" rx="2" fill="#8ad4be" />
                  <rect x="116" y={y} width="16" height="12" rx="2" fill="#ffd1a8" />
                </g>
              ))}
              {[74, 96, 118].map((y) => (
                <rect key={y} x="162" y={y} width="30" height="10" rx="2" fill="#d9edf7" />
              ))}
            </svg>
          </div>
          <div className="diorama-layer diorama-front">
            <div className="diorama-chip">IT &amp; DESKS</div>
            <div className="diorama-float-dot" />
          </div>
        </div>
      );

    case "bike":
      return (
        <div className="diorama diorama-bike" aria-hidden="true">
          <div className="diorama-layer diorama-back">
            <div className="diorama-speed-lines" />
            <div className="diorama-grid-floor floor-dark" />
          </div>
          <div className="diorama-layer diorama-mid">
            <svg viewBox="0 0 280 180" className="diorama-svg">
              <circle cx="82" cy="126" r="28" fill="none" stroke="#ff8752" strokeWidth="8" />
              <circle cx="198" cy="126" r="28" fill="none" stroke="#ff8752" strokeWidth="8" />
              <circle cx="82" cy="126" r="10" fill="#ffd1a8" />
              <circle cx="198" cy="126" r="10" fill="#ffd1a8" />
              <path
                d="M82 126 L124 88 L174 88 L198 126 M124 88 L142 126 L174 88 M168 88 L156 64 L182 60"
                fill="none"
                stroke="#ffffff"
                strokeWidth="8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <rect x="98" y="76" width="38" height="10" rx="5" fill="#187b58" />
            </svg>
          </div>
          <div className="diorama-layer diorama-front">
            <div className="diorama-chip chip-dark">PROTECTED CARRIER</div>
          </div>
        </div>
      );

    case "storage":
      return (
        <div className="diorama diorama-storage" aria-hidden="true">
          <div className="diorama-layer diorama-back">
            <div className="diorama-sun sun-amber" />
            <div className="diorama-grid-floor" />
          </div>
          <div className="diorama-layer diorama-mid">
            <svg viewBox="0 0 280 180" className="diorama-svg">
              <rect x="64" y="34" width="152" height="122" rx="10" fill="#172f46" />
              <line x1="64" y1="74" x2="216" y2="74" stroke="#ff8752" strokeWidth="5" />
              <line x1="64" y1="116" x2="216" y2="116" stroke="#ff8752" strokeWidth="5" />
              <rect x="78" y="46" width="42" height="26" rx="4" fill="#e9a966" />
              <rect x="130" y="46" width="36" height="26" rx="4" fill="#8ad4be" />
              <rect x="82" y="86" width="54" height="28" rx="4" fill="#f0c27d" />
              <rect x="148" y="84" width="52" height="30" rx="4" fill="#e95b22" />
              <rect x="96" y="126" width="90" height="26" rx="4" fill="#d9a164" />
            </svg>
          </div>
          <div className="diorama-layer diorama-front">
            <div className="diorama-chip">SHORT &amp; LONG TERM</div>
          </div>
        </div>
      );

    case "route":
      return (
        <div className="diorama diorama-route" aria-hidden="true">
          <div className="diorama-layer diorama-back">
            <div className="diorama-orb orb-teal" />
            <div className="diorama-grid-floor floor-dark" />
          </div>
          <div className="diorama-layer diorama-mid">
            <svg viewBox="0 0 280 180" className="diorama-svg">
              <path
                d="M44 134 C96 42, 178 148, 236 52"
                fill="none"
                stroke="#ff9662"
                strokeWidth="5"
                strokeDasharray="10 8"
                strokeLinecap="round"
              />
              <circle cx="44" cy="134" r="14" fill="#187b58" />
              <circle cx="44" cy="134" r="6" fill="#ffffff" />
              <circle cx="144" cy="96" r="10" fill="#ffd166" />
              <circle cx="236" cy="52" r="16" fill="#e95b22" />
              <circle cx="236" cy="52" r="7" fill="#ffffff" />
            </svg>
          </div>
          <div className="diorama-layer diorama-front">
            <div className="diorama-chip chip-dark">ALL-INDIA ROAD</div>
          </div>
        </div>
      );

    default:
      return (
        <div className="diorama diorama-warehouse" aria-hidden="true">
          <div className="diorama-layer diorama-back">
            <div className="diorama-sun sun-mint" />
            <div className="diorama-grid-floor" />
          </div>
          <div className="diorama-layer diorama-mid">
            <svg viewBox="0 0 280 180" className="diorama-svg">
              <polygon points="140,28 42,74 238,74" fill="#172f46" />
              <rect x="54" y="74" width="172" height="82" rx="6" fill="#ffffff" />
              <rect x="82" y="96" width="116" height="60" rx="4" fill="#e8eef2" />
              {[106, 118, 130, 142].map((y) => (
                <line key={y} x1="82" y1={y} x2="198" y2={y} stroke="#b6c6d4" strokeWidth="2" />
              ))}
              <rect x="116" y="128" width="48" height="28" rx="4" fill="#e95b22" />
            </svg>
          </div>
          <div className="diorama-layer diorama-front">
            <div className="diorama-chip">TIMELINE MATCHED</div>
          </div>
        </div>
      );
  }
}
