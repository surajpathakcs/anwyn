"use client";

import { useEffect, useId, useRef, useState, type ReactElement } from "react";
import { clamp } from "../internal/math";
import { cx } from "../internal/cx";
import { useColorScheme, useReducedMotion } from "../internal/media";
import { useMergedRefs } from "../internal/ref";
import { runBackdrop, type Weather } from "./engine";
import { Still } from "./still";
import type { BackdropProps } from "./types";

/** Weather for a page: a few quiet skies and surfaces that move as slowly as the real ones. */
export function Backdrop(props: BackdropProps): ReactElement {
  const {
    children,
    kind = "dawn",
    colours,
    pace = 1,
    strength = 1,
    seed = 1,
    theme = "auto",
    className,
    style,
    ref,
    ...rest
  } = props;
  const much = clamp(Number.isFinite(strength) ? strength : 1);
  const root = useRef<HTMLDivElement>(null);
  const setRoot = useMergedRefs(ref, root);
  const canvas = useRef<HTMLCanvasElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const weather = useRef<Weather | null>(null);
  const calm = useReducedMotion();
  const scheme = useColorScheme(theme);
  const id = useId().replace(/\W/g, "");
  // Which kind the drawing is of: until a new one is there, its still picture is.
  const [drawn, setDrawn] = useState<{ of: string; state: "ready" | "still" } | null>(null);
  const of = `${kind} ${String(seed)}`;

  useEffect(() => {
    if (!root.current || !canvas.current || !content.current) return;
    const run = runBackdrop({
      root: root.current,
      canvas: canvas.current,
      content: content.current,
      kind,
      seed,
      calm,
      onState: (state) => setDrawn({ of: `${kind} ${String(seed)}`, state }),
    });
    weather.current = run;
    return () => {
      weather.current = null;
      run.dispose();
    };
  }, [kind, seed, calm]);
  useEffect(() => weather.current?.pace(pace), [pace, kind, seed, calm]);
  useEffect(() => weather.current?.strength(much), [much, kind, seed, calm]);
  const own = colours?.slice(0, 4).join("|");
  useEffect(() => weather.current?.colours(), [scheme, own, className]);

  const vars: Record<string, string | number> = { "--anwyn-backdrop-strength": much };
  colours?.slice(0, 4).forEach((colour, i) => (vars[`--anwyn-backdrop-${String(i + 1)}`] = colour));

  return (
    <div
      {...rest}
      ref={setRoot}
      className={cx("anwyn-backdrop", className)}
      style={{ ...vars, ...style }}
      data-anwyn-theme={theme}
      data-anwyn-kind={kind}
      data-anwyn-state={drawn?.of === of ? drawn.state : "loading"}
    >
      <div className="anwyn-backdrop-picture" aria-hidden="true">
        <Still kind={kind} seed={seed} id={id} />
        <canvas key={of} ref={canvas} className="anwyn-backdrop-canvas" />
      </div>
      <div ref={content} className="anwyn-backdrop-content">
        {children}
      </div>
    </div>
  );
}
