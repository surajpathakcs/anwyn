import { useEffect, useRef, useState, type CSSProperties, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useReducedMotion } from "../internal/media";
import { createMarquee, type MarqueeHandle } from "./engine";
import type { MarqueeProps } from "./types";

/** A band that keeps going round. It can be dragged and thrown, and it leans as it hurries. */
export function Marquee({
  children,
  label,
  speed = 40,
  gap,
  lean = true,
  pauseOnHover = true,
  fade = true,
  direction = "row",
  labels,
  theme = "auto",
  className,
  style,
  ...rest
}: MarqueeProps): ReactElement {
  const view = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const handle = useRef<MarqueeHandle | null>(null);
  const [copies, setCopies] = useState(2);
  const [paused, setPaused] = useState(false);
  const still = useReducedMotion();
  const pace = Number.isFinite(speed) ? speed : 40;
  const upright = direction === "column";

  useEffect(() => {
    if (!view.current || !track.current) return;
    const marquee = createMarquee({
      view: view.current,
      track: track.current,
      speed: pace,
      upright,
      lean,
      pauseOnHover,
      still,
      onCopies: setCopies,
    });
    handle.current = marquee;
    return () => {
      marquee.dispose();
      handle.current = null;
    };
  }, [pace, upright, lean, pauseOnHover, still]);
  // After the one above, so a new engine hears it too.
  useEffect(() => {
    handle.current?.hold(paused);
  }, [paused, pace, upright, lean, pauseOnHover, still]);

  const space = typeof gap === "number" ? `${gap}px` : gap;
  return (
    <div
      role="group"
      {...rest}
      aria-label={label}
      className={cx("anwyn-marquee", className)}
      style={{ ...(space === undefined ? null : ({ "--anwyn-marquee-gap": space } as CSSProperties)), ...style }}
      data-anwyn-theme={theme}
      data-anwyn-direction={direction}
      data-anwyn-fade={fade ? "" : undefined}
      data-anwyn-paused={paused ? "" : undefined}
    >
      <div ref={view} className="anwyn-marquee-view">
        <div ref={track} className="anwyn-marquee-track">
          <div className="anwyn-marquee-group">{children}</div>
          {Array.from({ length: copies - 1 }, (_, i) => (
            <div key={i} className="anwyn-marquee-group" aria-hidden="true" inert>
              {children}
            </div>
          ))}
        </div>
      </div>
      <button
        type="button"
        className="anwyn-marquee-pause"
        aria-label={paused ? (labels?.play ?? "Play") : (labels?.pause ?? "Pause")}
        onClick={() => setPaused(!paused)}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d={paused ? "M5 3.5v9l7.5-4.5z" : "M4.5 3.5h2.5v9H4.5zM9 3.5h2.5v9H9z"} />
        </svg>
      </button>
    </div>
  );
}
