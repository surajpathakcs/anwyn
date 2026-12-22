"use client";

import { useEffect, useRef, type ReactNode } from "react";

const PANEL = 150; // height of each third of the sheet, in px

/**
 * Sketch: a letter folded in three, sealed with wax. As it scrolls up the screen the seal lifts,
 * the bottom third opens and then the top, and you read what's inside. Scrolling back folds it.
 */
export function Letter({ children, seal = "A" }: { children: ReactNode; seal?: string }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const clamp = (v: number) => Math.max(0, Math.min(1, v));
    const update = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // Sealed until the letter's middle is three quarters of the way down the screen, open by the time it's a little above the middle.
      const p = still ? 1 : clamp((vh * 0.78 - (r.top + r.height / 2)) / (vh * 0.36));
      el.style.setProperty("--seal", String(clamp(1 - p / 0.18)));
      el.style.setProperty("--bottom", `${180 * (1 - ease(clamp((p - 0.15) / 0.4)))}deg`);
      el.style.setProperty("--top", `${-180 * (1 - ease(clamp((p - 0.5) / 0.42)))}deg`);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Each third of the sheet is a window onto the same letter, shifted to its part.
  const slice = (n: number) => (
    <div className="lab-letter-text" style={{ transform: `translateY(${-n * PANEL}px)`, height: PANEL * 3 }} aria-hidden={n !== 1 || undefined}>
      {children}
    </div>
  );

  return (
    <div ref={root} className="lab-letter" style={{ ["--panel" as string]: `${PANEL}px` }}>
      <div className="lab-letter-panel lab-letter-top">
        <div className="lab-letter-face">{slice(0)}</div>
        <div className="lab-letter-back">
          <span className="lab-letter-seal" aria-hidden>{seal}</span>
        </div>
      </div>
      <div className="lab-letter-panel lab-letter-mid">
        <div className="lab-letter-face">{slice(1)}</div>
      </div>
      <div className="lab-letter-panel lab-letter-bottom">
        <div className="lab-letter-face">{slice(2)}</div>
        <div className="lab-letter-back" />
      </div>
    </div>
  );
}
