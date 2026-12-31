import { useEffect, useRef, useState, type CSSProperties, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { clamp } from "../internal/math";
import { useColorScheme, useReducedMotion } from "../internal/media";
import { useLatest, useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { createGlide, type Glide } from "./engine";
import { layStrip, ratioOf, wrap } from "./strip";
import type { GlassCarouselProps } from "./types";

const slideName = (n: number, of: number): string => `${n} of ${of}`;

/** Pictures on an endless strip that bends at both sides, as if it ran behind the rounded edge of thick glass. */
export function GlassCarousel({
  label,
  items,
  bend = 1,
  index,
  defaultIndex = 0,
  onIndexChange,
  crossOrigin,
  labels,
  theme = "auto",
  className,
  style,
  ref,
  ...rest
}: GlassCarouselProps): ReactElement {
  const count = items.length;
  const name = labels?.slide ?? slideName;
  const root = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(root, ref);
  const room = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const said = useRef<HTMLParagraphElement>(null);
  const engine = useRef<Glide>(null);
  // Enough copies to fill a wide screen. Known once it has been measured.
  const [copies, setCopies] = useState(1);
  // What the server draws. From then on the engine keeps the strip and the name.
  const [first] = useState(() => clamp(Math.round(index ?? defaultIndex) || 0, 0, Math.max(0, count - 1)));
  const at = useRef(first);
  const changed = useLatest(onIndexChange);
  const strength = clamp(Number.isFinite(bend) ? bend : 1, 0, 2);
  const give = useLatest(strength);
  const still = useReducedMotion();
  const scheme = useColorScheme(theme);

  const all = Array.from({ length: count * copies }, (_, i) => ({ ...items[i % count], i }));
  const ratios = all.map(({ ratio }) => ratioOf(ratio));
  const pictures = JSON.stringify([crossOrigin, items.map(({ src, ratio }) => [src, ratio])]);

  useEffect(() => {
    if (!root.current || !room.current || !canvas.current) return;
    const list = JSON.parse(pictures) as readonly [unknown, readonly [string, number?][]];
    const own = list[1].map(([, ratio]) => ratioOf(ratio ?? undefined));
    const made = createGlide({
      root: root.current,
      room: room.current,
      canvas: canvas.current,
      count: own.length,
      ratios: Array.from({ length: own.length * copies }, (_, i) => own[i % own.length]),
      start: Math.min(at.current, Math.max(0, own.length - 1)),
      bend: give,
      onIndex: (to) => {
        at.current = to;
        changed.current?.(to);
      },
      onCopies: (needed) => setCopies((now) => Math.max(now, needed)),
    });
    engine.current = made;
    return () => {
      made.dispose();
      engine.current = null;
    };
  }, [pictures, copies, still, give, changed]);

  useEffect(() => {
    if (index === undefined || index === at.current) return;
    at.current = index;
    engine.current?.go(index, false);
  }, [index]);
  useEffect(() => engine.current?.recolour(), [scheme, strength]);

  const step = (by: -1 | 1): void => {
    engine.current?.step(by);
    const { title, alt } = items[at.current];
    if (said.current) said.current.textContent = `${title ?? alt}, ${name(at.current + 1, count)}`;
  };
  const arrow = (by: -1 | 1, words: string): ReactElement => (
    <button type="button" className="anwyn-glass-arrow" aria-label={words} onClick={() => step(by)}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d={by < 0 ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"} />
      </svg>
    </button>
  );

  // The strip as the engine will lay it, so nothing jumps when it takes over: heights and gaps away from the middle.
  const strip = layStrip(ratios, 1, 0);
  const lie = (i: number): CSSProperties => {
    const heights = strip.middles[i] - strip.middles[first];
    const near = wrap(heights, strip.round);
    const gaps = i - first + all.length * Math.round((near - heights) / strip.round);
    return { "--ratio": ratios[i], "--heights": +near.toFixed(4), "--gaps": gaps } as CSSProperties;
  };

  return (
    <div
      {...rest}
      ref={merged}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      className={cx("anwyn-glass", className)}
      data-anwyn-theme={theme}
      style={{ "--bend": strength, ...style } as CSSProperties}
    >
      <div ref={room} className="anwyn-glass-room" tabIndex={count > 1 ? 0 : undefined}>
        <canvas ref={canvas} aria-hidden="true" />
        {all.map(({ i, src, alt, title, href }) => {
          const copy = i >= count;
          const inside = (
            <>
              <img src={src} alt={copy ? "" : alt} crossOrigin={crossOrigin} decoding="async" draggable={false} />
              {title === undefined || copy ? null : <span style={srOnly}>{title}</span>}
            </>
          );
          return (
            <div
              key={i}
              data-card=""
              className="anwyn-glass-card"
              style={lie(i)}
              {...(copy ? { "aria-hidden": true } : { role: "group", "aria-label": name(i + 1, count) })}
            >
              {href === undefined ? (
                inside
              ) : (
                <a href={href} tabIndex={copy ? -1 : undefined} draggable={false}>
                  {inside}
                </a>
              )}
            </div>
          );
        })}
      </div>
      {count < 2 && !items.some(({ title }) => title) ? null : (
        <div className="anwyn-glass-foot">
          <div className="anwyn-glass-names" aria-hidden="true">
            {items.map(({ title }, i) => (
              <span key={i} data-name="" data-on={i === first ? "" : undefined}>
                {title}
              </span>
            ))}
          </div>
          {count < 2 ? null : (
            <div className="anwyn-glass-arrows">
              {arrow(-1, labels?.previous ?? "Previous")}
              {arrow(1, labels?.next ?? "Next")}
            </div>
          )}
          <p ref={said} aria-live="polite" style={srOnly} />
        </div>
      )}
    </div>
  );
}
