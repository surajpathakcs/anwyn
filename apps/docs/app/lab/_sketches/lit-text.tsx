"use client";

import { useEffect, useRef } from "react";

/**
 * Sketch: a sentence whose words come up from muted to full, in reading order, as it scrolls
 * past; scrolling back dims them again. Screen readers get the sentence whole.
 */
export function LitText({ lines }: { lines: string[] }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const sentence = lines.join(" ");

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const words = Array.from(el.querySelectorAll<HTMLElement>("[data-word]"));
    let lit = 0, frame = 0;
    const update = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const progress = (vh * 0.8 - r.top) / (r.height + vh * 0.35);
      const next = Math.max(0, Math.min(words.length, Math.ceil(progress * words.length)));
      if (next === lit) return;
      for (let i = Math.min(lit, next); i < Math.max(lit, next); i++) words[i].toggleAttribute("data-lit", i < next);
      lit = next;
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    el.toggleAttribute("data-armed", true);
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
      el.removeAttribute("data-armed");
      words.forEach((w) => w.removeAttribute("data-lit"));
    };
  }, []);

  return (
    <p ref={ref} aria-label={sentence} className="lab-lit text-[clamp(1.6rem,4.2vw,2.6rem)] font-medium leading-[1.15] tracking-tight">
      {lines.map((line) => (
        <span key={line} aria-hidden className="block">
          {line.split(" ").map((w, i) => (
            <span key={i} data-word>
              {w}{" "}
            </span>
          ))}
        </span>
      ))}
    </p>
  );
}
