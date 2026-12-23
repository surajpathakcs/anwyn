import { useEffect, useRef, useState, type CSSProperties, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { clamp } from "../internal/math";
import { useReducedMotion } from "../internal/media";
import { useLatest, useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { createEngine, type Engine } from "./engine";
import { Side } from "./side";
import type { CompareProps } from "./types";

const inRange = (value: number | undefined): number | undefined =>
  value === undefined || Number.isNaN(value) ? undefined : clamp(value, 0, 100);

/** Two pictures, or two of anything, under one edge. */
export function Compare({
  before,
  after,
  beforeLabel,
  afterLabel,
  value,
  defaultValue = 50,
  onValueChange,
  label = "Compare",
  valueText = (at) => `${at}% before`,
  follow = false,
  className,
  style,
  ref,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onLostPointerCapture,
  onKeyDown,
  ...rest
}: CompareProps): ReactElement {
  const root = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(root, ref);
  const input = useRef<HTMLInputElement>(null);
  const engine = useRef<Engine | null>(null);
  const still = useReducedMotion();
  const [failed, setFailed] = useState(false);
  const [own, setOwn] = useState(() => inRange(value) ?? inRange(defaultValue) ?? 50);
  // The engine writes the variable from here on. A value that never changes keeps React's hands off it.
  const [first] = useState(own);
  const now = inRange(value) ?? own;
  const latest = useLatest({ now, onValueChange });

  const report = (next: number): void => {
    setOwn(next);
    latest.current.onValueChange?.(next);
  };
  const reporter = useLatest(report);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const made = createEngine(el, latest.current.now, (next) => reporter.current(next));
    engine.current = made;
    return () => {
      made.dispose();
      engine.current = null;
    };
  }, [latest, reporter]);

  useEffect(() => {
    if (value !== undefined && !Number.isNaN(value)) engine.current?.go(value);
  }, [value]);

  const onError = (): void => setFailed(true);

  return (
    <div
      {...rest}
      ref={merged}
      className={cx("anwyn-compare", className)}
      style={{ "--anwyn-compare-at": first, ...style } as CSSProperties}
      data-anwyn-state={failed ? "error" : still ? "still" : "ready"}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        if (event.defaultPrevented) return;
        if (!engine.current?.down(event.nativeEvent)) return;
        if (event.pointerType !== "mouse") return;
        event.preventDefault(); // or the drag selects words
        event.currentTarget.setAttribute("data-anwyn-pointed", "");
        input.current?.focus({ preventScroll: true });
      }}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        if (event.defaultPrevented) return;
        engine.current?.move(event.nativeEvent, follow);
      }}
      onPointerUp={(event) => {
        onPointerUp?.(event);
        if (event.defaultPrevented) return;
        engine.current?.up(event.nativeEvent);
      }}
      onPointerCancel={(event) => {
        onPointerCancel?.(event);
        if (event.defaultPrevented) return;
        engine.current?.lose(event.nativeEvent);
      }}
      onLostPointerCapture={(event) => {
        onLostPointerCapture?.(event);
        if (event.defaultPrevented) return;
        // A finger's own capture ends when ours begins, on a child: that one isn't a loss.
        if (event.target === event.currentTarget) engine.current?.lose(event.nativeEvent);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented) return;
        event.currentTarget.removeAttribute("data-anwyn-pointed");
        if (event.key === "Escape") engine.current?.cancel();
      }}
    >
      <Side side="before" content={before} onError={onError} />
      <Side side="after" content={after} onError={onError} />
      {beforeLabel ? <span className="anwyn-compare-label anwyn-compare-label-before">{beforeLabel}</span> : null}
      {afterLabel ? <span className="anwyn-compare-label anwyn-compare-label-after">{afterLabel}</span> : null}
      <input
        ref={input}
        className="anwyn-compare-input"
        type="range"
        min={0}
        max={100}
        step={1}
        value={Math.round(now)}
        aria-label={label}
        aria-valuetext={valueText(Math.round(now))}
        style={srOnly}
        onChange={(event) => {
          const next = Number(event.currentTarget.value);
          engine.current?.go(next);
          report(next);
        }}
      />
      <span className="anwyn-compare-edge" aria-hidden="true">
        <span className="anwyn-compare-handle">
          <svg viewBox="0 0 24 24" focusable="false">
            <path className="anwyn-compare-left" d="M9 8 5 12l4 4" />
            <path className="anwyn-compare-right" d="m15 8 4 4-4 4" />
          </svg>
        </span>
      </span>
    </div>
  );
}
