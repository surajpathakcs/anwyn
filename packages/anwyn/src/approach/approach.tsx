import { Children, isValidElement, useEffect, useRef, type CSSProperties, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { clamp } from "../internal/math";
import { useReducedMotion } from "../internal/media";
import { useMergedRefs } from "../internal/ref";
import { createApproach } from "./engine";
import { Title } from "./title";
import type { ApproachProps } from "./types";
import { playInView } from "./video";

const within = (value: number, lo: number, hi: number, fallback: number): number =>
  Number.isFinite(value) ? clamp(value, lo, hi) : fallback;

/** A photo that comes towards you: it grows as the page scrolls until it fills the window, then your words appear. */
export function Approach({
  media,
  children,
  from,
  title,
  length = 1.5,
  shade = 0.35,
  theme = "auto",
  className,
  style,
  ref,
  ...rest
}: ApproachProps): ReactElement {
  const root = useRef<HTMLElement>(null);
  const picture = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs<HTMLElement>(root, ref);
  const still = useReducedMotion();
  const lines = Children.toArray(children);
  const titled = title !== undefined && title !== null && title !== false;

  useEffect(() => {
    const el = root.current;
    if (!el || !words.current) return;
    if (!still) return createApproach(el, words.current);
    el.setAttribute("data-anwyn-state", "still");
    return () => el.removeAttribute("data-anwyn-state");
  }, [still]);

  useEffect(() => {
    if (!still && picture.current) return playInView(picture.current);
  }, [still, media]);

  return (
    <section
      {...rest}
      ref={merged}
      className={cx("anwyn-approach", className)}
      data-anwyn-theme={theme}
      style={
        {
          // A percentage would mean the height in the top and bottom insets, so it is said in window widths.
          "--anwyn-approach-from": (from?.width ?? "min(60%, 40rem)").replaceAll("%", "cqw"),
          "--anwyn-approach-ratio": within(from?.ratio ?? 1.5, 0.2, 5, 1.5),
          "--anwyn-approach-radius": from?.radius ?? "1em",
          "--anwyn-approach-length": within(length, 0.25, 6, 1.5),
          "--anwyn-approach-shade": within(shade, 0, 1, 0.35),
          "--anwyn-approach-step": 0.05 / Math.max(1, lines.length - 1),
          ...style,
        } as CSSProperties
      }
    >
      <div className="anwyn-approach-stage">
        {titled ? <Title>{title}</Title> : null}
        <div className="anwyn-approach-window">
          <div ref={picture} className="anwyn-approach-media">
            {media}
          </div>
          <div className="anwyn-approach-shade" aria-hidden="true" />
          {titled ? <Title over>{title}</Title> : null}
        </div>
      </div>
      <div ref={words} className="anwyn-approach-words">
        {lines.map((line, i) => (
          <div key={isValidElement(line) && line.key !== null ? line.key : i} style={{ "--i": i } as CSSProperties}>
            {line}
          </div>
        ))}
      </div>
    </section>
  );
}
