"use client";

import { useEffect, useRef, useState } from "react";

const RAD = Math.PI / 180;
const R = 150; // dial radius in the 360 x 360 viewBox
const PIN = 46; // height of the pin that casts the shadow, in the same units

/** Where the sun is, seen from a place on Earth: altitude above the horizon, azimuth from north. */
function sun(ms: number, lat: number, lon: number) {
  const d = ms / 86400000 - 10957.5; // days since noon on 1 Jan 2000, UTC
  const g = (357.529 + 0.98560028 * d) * RAD;
  const q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const e = (23.439 - 0.00000036 * d) * RAD;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const gmst = (((18.697374558 + 24.06570982441908 * d) % 24) + 24) % 24;
  const H = (gmst * 15 + lon) * RAD - ra;
  const f = lat * RAD;
  const alt = Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(f) - Math.sin(f) * Math.cos(H));
  return { alt, az };
}

/** The end of the pin's shadow, from the centre of the dial (north is up). */
function shadow(ms: number, lat: number, lon: number) {
  const { alt, az } = sun(ms, lat, lon);
  if (alt <= 0.02) return null;
  const len = Math.min(R * 0.96, PIN / Math.tan(alt));
  const dir = az + Math.PI;
  return { x: Math.sin(dir) * len, y: -Math.cos(dir) * len, dir };
}

function localHours(ms: number, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(ms);
  const h = Number(parts.find((p) => p.type === "hour")?.value);
  const m = Number(parts.find((p) => p.type === "minute")?.value);
  return h + m / 60;
}

/**
 * Sketch: the time somewhere, told by the sun. A pin's shadow falls where it really falls right
 * now in that place, and the hour marks are where it will fall today. Run a finger or pointer
 * across the dial to move through the day; let go and it comes back to now.
 */
export function Sundial({ lat, lon, timeZone, place }: { lat: number; lon: number; timeZone: string; place: string }) {
  const [shown, setShown] = useState<number | null>(null);
  const target = useRef<number | null>(null);

  // One loop: the shown moment eases toward the scrubbed one, or toward now, so the shadow sweeps.
  // It only re-renders when the shown time moves by more than a second.
  useEffect(() => {
    let s = 0;
    let raf = 0;
    const tick = () => {
      const goal = target.current ?? Date.now();
      const next = !s || Math.abs(goal - s) < 30000 ? goal : s + (goal - s) * 0.12;
      if (Math.abs(next - s) > 1000) {
        s = next;
        setShown(s);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const scrub = (e: React.PointerEvent<SVGSVGElement>) => {
    const now = Date.now();
    const r = e.currentTarget.getBoundingClientRect();
    const f = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    const h = 5 + f * 15; // 5 in the morning to 8 at night
    target.current = now + (h - localHours(now, timeZone)) * 3600000;
  };
  const release = () => {
    target.current = null;
  };

  const t = shown;
  const tip = t === null ? null : shadow(t, lat, lon);
  const time = t === null ? "" : new Intl.DateTimeFormat("en-GB", { timeZone, hour: "numeric", minute: "2-digit", hour12: true }).format(t);

  // Today's hour marks: where the shadow falls on each whole hour while the sun is up.
  const marks: { h: number; x: number; y: number; dir: number }[] = [];
  if (t !== null) {
    const base = t - localHours(t, timeZone) * 3600000;
    for (let h = 4; h <= 20; h++) {
      const s = shadow(base + h * 3600000, lat, lon);
      if (s) marks.push({ h, x: Math.sin(s.dir), y: -Math.cos(s.dir), dir: s.dir });
    }
  }

  return (
    <figure className="flex flex-col items-center">
      <svg
        viewBox="-180 -180 360 360"
        className="lab-dial w-[340px] max-w-full touch-none cursor-ew-resize"
        role="img"
        aria-label={`Sundial for ${place}: ${tip ? time : "the sun is down"}`}
        onPointerMove={scrub}
        onPointerDown={scrub}
        onPointerLeave={release}
        onPointerUp={(e) => e.pointerType !== "mouse" && release()}
      >
        <defs>
          <radialGradient id="stone" cx="40%" cy="35%" r="75%">
            <stop offset="0%" stopColor="var(--dial-hi)" />
            <stop offset="100%" stopColor="var(--dial-lo)" />
          </radialGradient>
          <filter id="soft" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.2" />
          </filter>
        </defs>
        <circle r={R + 14} fill="var(--dial-rim)" />
        <circle r={R} fill="url(#stone)" />
        <circle r={R - 26} fill="none" stroke="var(--dial-line)" strokeWidth={0.6} />
        {marks.map((m) => (
          <g key={m.h}>
            <line x1={m.x * (R - 22)} y1={m.y * (R - 22)} x2={m.x * (R - 6)} y2={m.y * (R - 6)} stroke="var(--dial-ink)" strokeWidth={m.h % 3 === 0 ? 1.6 : 0.8} />
            {m.h % 3 === 0 && (
              <text x={m.x * (R - 40)} y={m.y * (R - 40)} textAnchor="middle" dominantBaseline="central" fontSize="11" fill="var(--dial-ink)" style={{ fontVariantNumeric: "tabular-nums" }}>
                {((m.h + 11) % 12) + 1}
              </text>
            )}
          </g>
        ))}
        <text y={-R + 12} textAnchor="middle" fontSize="8" letterSpacing="2" fill="var(--dial-ink)" opacity={0.6}>N</text>
        {tip && (
          <path
            d={`M ${-Math.cos(tip.dir) * 4} ${-Math.sin(tip.dir) * 4} L ${tip.x} ${tip.y} L ${Math.cos(tip.dir) * 4} ${Math.sin(tip.dir) * 4} Z`}
            fill="var(--dial-shadow)"
            filter="url(#soft)"
          />
        )}
        <circle r={5} fill="var(--dial-pin)" />
        <circle r={2} cx={-1.2} cy={-1.2} fill="var(--dial-pin-hi)" />
        {!tip && <circle r={R} fill="var(--dial-night)" />}
      </svg>
      <figcaption className="mt-4 text-sm text-muted" style={{ fontVariantNumeric: "tabular-nums" }}>
        {t === null ? "\u00a0" : tip ? `${time} in ${place}` : `${time} in ${place}. The sun is down.`}
      </figcaption>
    </figure>
  );
}
