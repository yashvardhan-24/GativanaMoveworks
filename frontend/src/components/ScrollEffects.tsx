"use client";

import { useEffect } from "react";

export function ScrollEffects() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const root = document.documentElement;

    const revealTargets = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    revealTargets.forEach((el, index) => {
      el.classList.add("reveal");
      el.style.setProperty("--reveal-delay", `${(index % 4) * 75}ms`);
    });

    if (reduced) {
      revealTargets.forEach((el) => el.classList.add("is-visible"));
      root.style.setProperty("--scroll-progress", "0");
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    revealTargets.forEach((el) => observer.observe(el));

    let rafId = 0;
    const updateScroll = () => {
      rafId = 0;
      const scrollY = window.scrollY || 0;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, scrollY / maxScroll));

      root.style.setProperty("--scroll-y", `${scrollY.toFixed(1)}px`);
      root.style.setProperty("--scroll-progress", progress.toFixed(4));

      // Per-section normalized progress for parallax visuals
      document.querySelectorAll<HTMLElement>("[data-parallax-stage]").forEach((stage) => {
        const rect = stage.getBoundingClientRect();
        const vh = window.innerHeight || 1;
        const p = Math.min(1, Math.max(0, (vh - rect.top) / (vh + rect.height)));
        const varName = stage.dataset.parallaxStage || "--stage-p";
        stage.style.setProperty(varName, p.toFixed(4));
      });
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateScroll);
    };

    updateScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div className="scroll-progress-track" aria-hidden="true">
      <div className="scroll-progress-bar" />
    </div>
  );
}
