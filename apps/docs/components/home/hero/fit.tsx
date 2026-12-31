"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

/** One line of words, as large as the room it's in. It starts at about that size, so it doesn't jump. */
export function Fit({ children, className = "", start }: { children: ReactNode; className?: string; start: string }) {
  const box = useRef<HTMLSpanElement>(null);
  const words = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = box.current;
    const inside = words.current;
    if (!el || !inside) return;
    const fit = () => {
      const now = parseFloat(getComputedStyle(inside).fontSize);
      inside.style.fontSize = `${String((now * el.clientWidth) / inside.offsetWidth)}px`;
    };
    const seen = new ResizeObserver(fit);
    seen.observe(el);
    void document.fonts.ready.then(fit);
    return () => seen.disconnect();
  }, []);
  return (
    <span ref={box} className={`block ${className}`}>
      <span ref={words} className="inline-block whitespace-nowrap" style={{ fontSize: start }}>
        {children}
      </span>
    </span>
  );
}
