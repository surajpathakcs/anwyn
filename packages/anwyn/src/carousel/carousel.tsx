import { Children, isValidElement, useEffect, useRef, useState, type CSSProperties, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useLatest, useMergedRefs } from "../internal/ref";
import { createRail, type Rail } from "./engine";
import type { CarouselProps } from "./types";

const slideName = (n: number, of: number): string => `${n} of ${of}`;

/** Slides on a rail with weight: scroll it, or drag and throw it with a mouse. */
export function Carousel({
  label,
  children,
  size,
  gap,
  align = "center",
  index,
  defaultIndex = 0,
  onIndexChange,
  labels,
  theme = "auto",
  className,
  style,
  ref,
  ...rest
}: CarouselProps): ReactElement {
  const slides = Children.toArray(children);
  const count = slides.length;
  const name = labels?.slide ?? slideName;
  const root = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(root, ref);
  const rail = useRef<HTMLDivElement>(null);
  const engine = useRef<Rail>(null);
  // What the server draws. From then on the engine keeps the marks and arrows.
  const [first] = useState(() => Math.max(0, Math.min(count - 1, Math.round(index ?? defaultIndex))));
  const at = useRef(first);
  const changed = useLatest(onIndexChange);

  useEffect(() => {
    if (!root.current || !rail.current) return;
    const made = createRail({
      root: root.current,
      rail: rail.current,
      align,
      start: at.current,
      onIndex: (to) => {
        at.current = to;
        changed.current?.(to);
      },
    });
    engine.current = made;
    return () => {
      made.dispose();
      engine.current = null;
    };
  }, [count, align, size, gap, changed]);

  useEffect(() => {
    if (index === undefined || index === at.current) return;
    at.current = index;
    engine.current?.go(index, false);
  }, [index]);

  const arrow = (by: -1 | 1, words: string): ReactElement => (
    <button
      type="button"
      className="anwyn-carousel-arrow"
      data-anwyn-step={by < 0 ? "back" : "on"}
      aria-label={words}
      aria-disabled={by < 0 ? first <= 0 : first >= count - 1}
      onClick={(event) => engine.current?.step(by, event.currentTarget)}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d={by < 0 ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"} />
      </svg>
    </button>
  );

  return (
    <div
      {...rest}
      ref={merged}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      className={cx("anwyn-carousel", className)}
      data-anwyn-theme={theme}
      data-anwyn-align={align}
      style={{
        ...(size === undefined ? null : { "--anwyn-carousel-size": size }),
        ...(gap === undefined ? null : { "--anwyn-carousel-gap": gap }),
        ...style,
      }}
    >
      <div ref={rail} className="anwyn-carousel-rail" tabIndex={count > 0 ? 0 : undefined}>
        {slides.map((slide, i) => (
          <div
            key={isValidElement(slide) ? slide.key : i}
            role="group"
            aria-label={name(i + 1, count)}
            className="anwyn-carousel-slide"
          >
            <div className="anwyn-carousel-inner">{slide}</div>
          </div>
        ))}
      </div>
      {count < 2 ? null : (
        <div className="anwyn-carousel-controls">
          <div className="anwyn-carousel-marks">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                className="anwyn-carousel-mark"
                aria-label={name(i + 1, count)}
                aria-current={i === first ? "true" : undefined}
                style={{ "--on": i === first ? 1 : 0 } as CSSProperties}
                onClick={() => engine.current?.go(i, true)}
              />
            ))}
          </div>
          <div className="anwyn-carousel-arrows">
            {arrow(-1, labels?.previous ?? "Previous")}
            {arrow(1, labels?.next ?? "Next")}
          </div>
        </div>
      )}
    </div>
  );
}
