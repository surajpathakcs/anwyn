"use client";

import { useEffect, useRef, useState } from "react";

type Photo = { src: string; caption: string };

// Where each photo lands on the table, as a fraction of its width and height, and its tilt.
const SPOTS = [
  { x: 0.06, y: 0.1, r: -7 },
  { x: 0.3, y: 0.04, r: 4 },
  { x: 0.54, y: 0.14, r: -3 },
  { x: 0.18, y: 0.42, r: 6 },
  { x: 0.46, y: 0.46, r: -5 },
];

/**
 * Sketch: instant photos on a table. They come out dark and develop, one after another, once
 * the table is on screen. Pick one up and toss it; it slides and settles where it lands.
 */
export function Develop({ photos }: { photos: Photo[] }) {
  const table = useRef<HTMLDivElement>(null);
  const [round, setRound] = useState(0);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = table.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setShown(true), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className="w-full">
      <div ref={table} className="lab-table relative h-[560px] w-full overflow-hidden rounded-2xl">
        {photos.slice(0, SPOTS.length).map((p, i) => (
          <Polaroid key={`${round}-${i}`} photo={p} spot={SPOTS[i]} index={i} developing={shown} />
        ))}
      </div>
      <button
        type="button"
        onClick={() => setRound((r) => r + 1)}
        className="mt-4 text-sm text-muted underline decoration-rule underline-offset-4 hover:text-foreground"
      >
        Take them again
      </button>
    </div>
  );
}

function Polaroid({ photo, spot, index, developing }: { photo: Photo; spot: (typeof SPOTS)[number]; index: number; developing: boolean }) {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const card = el.current;
    const parent = card?.parentElement;
    if (!card || !parent) return;
    let x = spot.x * parent.clientWidth;
    let y = spot.y * parent.clientHeight;
    let r = spot.r;
    let vx = 0, vy = 0, vr = 0, raf = 0;
    let grab: { dx: number; dy: number; lx: number; ly: number; t: number } | null = null;
    const place = (lift = 0) => {
      card.style.transform = `translate(${x}px, ${y}px) rotate(${r}deg) scale(${1 + lift * 0.04})`;
      card.style.boxShadow = lift ? "0 26px 50px -12px rgb(0 0 0 / .35)" : "";
    };
    place();

    const slide = () => {
      vx *= 0.92; vy *= 0.92; vr *= 0.9;
      x += vx; y += vy; r += vr;
      // Keep it on the table.
      const maxX = parent.clientWidth - card.offsetWidth * 0.6, maxY = parent.clientHeight - card.offsetHeight * 0.6;
      if (x < -card.offsetWidth * 0.3 || x > maxX) { vx *= -0.5; x = Math.max(-card.offsetWidth * 0.3, Math.min(maxX, x)); }
      if (y < -card.offsetHeight * 0.3 || y > maxY) { vy *= -0.5; y = Math.max(-card.offsetHeight * 0.3, Math.min(maxY, y)); }
      place();
      raf = Math.abs(vx) + Math.abs(vy) + Math.abs(vr) > 0.05 ? requestAnimationFrame(slide) : 0;
    };

    let top = 10;
    const down = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      card.setPointerCapture(e.pointerId);
      top = Number(parent.dataset.top ?? 10) + 1;
      parent.dataset.top = String(top);
      card.style.zIndex = String(top);
      grab = { dx: e.clientX - x, dy: e.clientY - y, lx: e.clientX, ly: e.clientY, t: performance.now() };
      vx = vy = vr = 0;
      place(1);
    };
    const move = (e: PointerEvent) => {
      if (!grab) return;
      const now = performance.now();
      const dt = Math.max(8, now - grab.t);
      vx = ((e.clientX - grab.lx) / dt) * 16;
      vy = ((e.clientY - grab.ly) / dt) * 16;
      vr = vx * 0.12;
      grab.lx = e.clientX; grab.ly = e.clientY; grab.t = now;
      x = e.clientX - grab.dx; y = e.clientY - grab.dy;
      r += (vx * 0.05 - (r - spot.r) * 0.02);
      place(1);
    };
    const up = () => {
      if (!grab) return;
      grab = null;
      place();
      raf = requestAnimationFrame(slide);
    };
    card.addEventListener("pointerdown", down);
    card.addEventListener("pointermove", move);
    card.addEventListener("pointerup", up);
    card.addEventListener("pointercancel", up);
    return () => {
      cancelAnimationFrame(raf);
      card.removeEventListener("pointerdown", down);
      card.removeEventListener("pointermove", move);
      card.removeEventListener("pointerup", up);
      card.removeEventListener("pointercancel", up);
    };
  }, [spot]);

  return (
    <div ref={el} className="lab-polaroid absolute left-0 top-0 w-[38%] max-w-[200px] touch-none select-none" style={{ zIndex: index + 1 }}>
      <div className="lab-polaroid-photo" data-developing={developing || undefined} style={{ animationDelay: `${index * 0.9}s` }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.src} alt={photo.caption} draggable={false} />
      </div>
      <p className="lab-polaroid-caption">{photo.caption}</p>
    </div>
  );
}
