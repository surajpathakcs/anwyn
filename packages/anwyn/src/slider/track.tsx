import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { enter } from "../internal/native-event";
import { useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { Digits } from "./digits";
import { apart, fraction, move, snap } from "./steps";
import type { RangeSliderProps, SliderProps } from "./types";
import { useDrag } from "./use-drag";

type Shared = Omit<SliderProps, "value" | "defaultValue" | "onValueChange" | "onValueCommit">;

export interface TrackProps extends Shared {
  value?: readonly number[];
  defaultValue?: readonly number[];
  onChange: (values: number[]) => void;
  onCommit: (values: number[]) => void;
  range: boolean;
  minGap?: number;
  histogram?: RangeSliderProps["histogram"];
}

const at = (n: number): CSSProperties => ({ "--anwyn-slider-at": n }) as CSSProperties;

export function Track({
  value,
  defaultValue,
  onChange,
  onCommit,
  range,
  minGap = 0,
  histogram,
  label,
  min = 0,
  max = 100,
  step = 1,
  format = String,
  marks = [],
  name,
  disabled = false,
  theme = "auto",
  className,
  ref,
  onKeyDown,
  ...rest
}: TrackProps): ReactElement {
  const root = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(root, ref);
  const id = useDomId("anwyn-slider");
  const scale = { min, max, step };
  const start = defaultValue ?? (range ? [min, max] : [min]);
  const [own, setOwn] = useState(start);
  const values = (value ?? own).map((v) => snap(v, scale));
  if (range && values[0] > values[1]) values.reverse();

  // Kept apart from state: several moves can arrive before React renders again.
  const now = useRef(values);
  const committed = useRef(values);
  /** Set once the user has moved a thumb, so that a value the app changed is never reported as theirs. */
  const moved = useRef(false);
  useEffect(() => {
    now.current = values;
  });

  const set = (index: number, to: number): void => {
    const next = move(now.current, index, to, scale, minGap);
    if (next[index] === now.current[index]) return;
    if (!moved.current) committed.current = now.current;
    moved.current = true;
    now.current = next;
    setOwn(next);
    onChange(next);
  };
  /** Moves the real input, so that a form hears of a drag as it does of a key. */
  const slide = (index: number, to: number): void => {
    const input = root.current?.querySelectorAll("input")[index];
    const next = move(now.current, index, to, scale, minGap)[index];
    if (input && next !== now.current[index]) enter(input, String(next));
  };
  /** Whether there was anything to report. */
  const commit = (): boolean => {
    if (!moved.current) return false;
    moved.current = false;
    const next = now.current;
    if (next.every((v, i) => v === committed.current[i])) return false;
    committed.current = next;
    onCommit(next);
    return true;
  };
  const stops = marks.map((mark) => (typeof mark === "number" ? { value: mark, label: undefined } : mark));
  const onPointerDown = useDrag({
    root,
    scale,
    marks: stops.map((mark) => mark.value),
    values,
    disabled,
    slide,
    commit,
  });

  const reset = useRef(start);
  useEffect(() => {
    const form = root.current?.querySelector("input")?.form;
    if (!form) return;
    const back = (): void => {
      moved.current = false;
      setOwn(reset.current);
    };
    form.addEventListener("reset", back);
    return () => form.removeEventListener("reset", back);
  }, []);

  useLayoutEffect(() => {
    const el = root.current;
    const lane = el?.querySelector<HTMLElement>(".anwyn-slider-lane");
    if (!el || !lane || !range) return;
    const [first, second] = el.querySelectorAll<HTMLElement>(".anwyn-slider-pill");
    const distance = (fraction(values[1], scale) - fraction(values[0], scale)) * lane.offsetWidth;
    const push = apart(distance, first.offsetWidth, second.offsetWidth, 4);
    const flip = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    el.style.setProperty("--anwyn-slider-push", `${push * flip}px`);
  });

  const low = range ? fraction(values[0], scale) : 0;
  const high = fraction(values[values.length - 1], scale);
  const most = Math.max(1, ...(histogram ?? []));
  const said = values.map(format).join(" – ");

  return (
    <div
      {...rest}
      ref={merged}
      role="group"
      aria-labelledby={`${id}-label`}
      className={cx("anwyn-slider", className)}
      data-anwyn-theme={theme}
      data-anwyn-range={range || undefined}
      data-anwyn-disabled={disabled || undefined}
      data-anwyn-labelled={stops.some((mark) => mark.label !== undefined) || undefined}
      onKeyDown={(event) => {
        delete event.currentTarget.dataset.anwynPointed;
        onKeyDown?.(event);
      }}
    >
      <div className="anwyn-slider-head">
        <span id={`${id}-label`}>{label}</span>
        <span className="anwyn-slider-said">
          <span style={srOnly}>{said}</span>
          <Digits text={said} />
        </span>
      </div>
      {histogram ? (
        <div className="anwyn-slider-bars" aria-hidden="true">
          {histogram.map((count, i) => {
            const middle = (i + 0.5) / histogram.length;
            return (
              <span
                key={i}
                data-anwyn-in={(middle >= low && middle <= high) || undefined}
                style={{ height: `${(Math.max(0, count) / most) * 100}%` }}
              />
            );
          })}
        </div>
      ) : null}
      <div className="anwyn-slider-rail" onPointerDown={onPointerDown}>
        <div className="anwyn-slider-bed" aria-hidden="true" />
        <div className="anwyn-slider-lane">
          <div
            className="anwyn-slider-fill"
            aria-hidden="true"
            style={{ "--anwyn-slider-from": low, "--anwyn-slider-to": high } as CSSProperties}
          />
          {stops.map((mark) => (
            <span
              key={mark.value}
              className="anwyn-slider-mark"
              aria-hidden="true"
              data-anwyn-in={
                (mark.value >= (range ? values[0] : min) && mark.value <= values[values.length - 1]) || undefined
              }
              style={at(fraction(mark.value, scale))}
            >
              {mark.label === undefined ? null : <span>{mark.label}</span>}
            </span>
          ))}
          {values.map((v, i) => (
            <span
              key={i}
              className="anwyn-slider-thumb"
              data-anwyn-end={!range || i === 1 ? "end" : "start"}
              style={at(fraction(v, scale))}
            >
              <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={v}
                name={name}
                disabled={disabled}
                aria-label={range ? `${label}, ${i === 0 ? "lowest" : "highest"}` : label}
                aria-valuetext={format(v)}
                onChange={(event) => {
                  set(i, Number(event.currentTarget.value));
                  // The form reads it next, and one thumb can't pass the other.
                  event.currentTarget.value = String(now.current[i]);
                }}
                onKeyUp={commit}
                onBlur={commit}
              />
              <span className="anwyn-slider-knob" aria-hidden="true" />
              <span className="anwyn-slider-pill" aria-hidden="true">
                <Digits text={format(v)} />
              </span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
