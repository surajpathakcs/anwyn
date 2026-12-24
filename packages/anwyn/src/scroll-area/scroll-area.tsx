import { useRef, useState, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useIsoLayoutEffect, useLatest, useMergedRefs } from "../internal/ref";
import { createScroll } from "./engine";
import type { ScrollAreaProps } from "./types";

/** The browser's own scrolling, with a thin bar over it and edges that fade where there is more. */
export function ScrollArea({
  label,
  axis = "y",
  bars = "auto",
  fade = true,
  stickToEnd = false,
  viewportRef,
  theme = "auto",
  className,
  children,
  ref,
  onScroll,
  ...rest
}: ScrollAreaProps): ReactElement {
  const root = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const setRoot = useMergedRefs(root, ref);
  const setViewport = useMergedRefs(viewport, viewportRef);
  /** null until it has ever scrolled. After that it can keep a focus it already has. */
  const [scrolls, setScrolls] = useState<boolean | null>(null);
  const stick = useLatest(stickToEnd);

  useIsoLayoutEffect(() => {
    if (!root.current || !viewport.current || !content.current) return;
    return createScroll({
      root: root.current,
      viewport: viewport.current,
      content: content.current,
      axis,
      stick: () => stick.current,
      onScrolls: (yes) => setScrolls((was) => (yes ? true : was && false)),
    });
  }, [axis, bars, stick]);

  return (
    <div
      {...rest}
      ref={setRoot}
      className={cx("anwyn-scroll", className)}
      data-anwyn-theme={theme}
      data-anwyn-axis={axis}
      data-anwyn-bars={bars}
      data-anwyn-fade={fade ? "" : undefined}
    >
      <div
        ref={setViewport}
        className="anwyn-scroll-viewport"
        role={label && scrolls ? "region" : undefined}
        aria-label={scrolls ? label : undefined}
        tabIndex={scrolls === null ? undefined : scrolls ? 0 : -1}
        onScroll={onScroll}
      >
        <div ref={content} className="anwyn-scroll-content">
          {children}
        </div>
      </div>
      {bars === "hidden"
        ? null
        : (axis === "both" ? (["y", "x"] as const) : [axis]).map((way) => (
            <div key={way} className="anwyn-scroll-rail" data-anwyn-rail={way} aria-hidden="true">
              <div className="anwyn-scroll-bar" />
            </div>
          ))}
    </div>
  );
}
