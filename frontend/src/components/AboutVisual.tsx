export function AboutVisual() {
  return (
    <div className="about-stage" data-parallax-stage="--about-p" aria-hidden="true">
      <div className="about-sun" />
      <span className="about-label">DOMESTIC ROAD MOVES · ACROSS INDIA</span>
      <div className="about-route">
        <span />
        <span />
        <span />
      </div>
      <div className="about-van">
        <svg viewBox="0 0 260 140">
          <path d="M14 35h145v65H14zM159 54h53l33 35v11h-86z" />
          <path d="M175 62v26h58l-24-26z" fill="#ff8752" />
          <circle cx="62" cy="103" r="18" />
          <circle cx="211" cy="103" r="18" />
          <path d="M28 50h67v38H28z" fill="#2b5272" />
          <path d="M39 69h44m22-20h39v38h-39z" stroke="#ffffff" strokeOpacity="0.4" />
        </svg>
      </div>
      <div className="about-caption-card">
        <span>Pan-India domestic planning</span>
        <strong>One clear quote workflow.</strong>
      </div>
    </div>
  );
}
