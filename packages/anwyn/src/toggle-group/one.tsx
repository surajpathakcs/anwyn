import { useEffect, useRef, useState, type ReactElement } from "react";
import { useDomId } from "../internal/dom-id";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import { useEdges } from "../internal/use-edges";
import { Shell } from "./shell";
import { useReveal } from "./reveal";
import type { OneProps } from "./types";
import { useAlong } from "./use-along";
import { useMark } from "./use-mark";
import { keyOf } from "./walk";

/** One of a few: real radios, and a mark that slides to the chosen one. */
export function One({
  options,
  value,
  defaultValue = "",
  onValueChange,
  name,
  required = false,
  disabled = false,
  ...rest
}: OneProps): ReactElement {
  const id = useDomId("anwyn-toggle");
  const list = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState(defaultValue);
  const now = value ?? own;
  const start = value ?? defaultValue;
  const chosen = options.findIndex((option) => option.value === now);
  const { over, handlers } = useAlong();
  const key = keyOf(options);
  useMark(track, over ?? chosen, key);
  useReveal(track, chosen, key);
  useEdges(list, options.length);

  const choose = (next: string): void => {
    setOwn(next);
    onValueChange?.(next);
  };
  const latest = useLatest({ now, choose, back: () => setOwn(defaultValue) });

  // A reset ticks whichever radio has the attribute.
  useIsoLayoutEffect(() => {
    for (const radio of track.current?.querySelectorAll("input") ?? []) radio.defaultChecked = radio.value === start;
  });
  useEffect(() => {
    const radios = [...(track.current?.querySelectorAll("input") ?? [])];
    // One pressed before the script had come.
    const early = radios.find((radio) => radio.checked);
    if (early && early.value !== latest.current.now) latest.current.choose(early.value);

    const form = list.current?.closest("form");
    const reset = (): void => latest.current.back();
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, [latest]);

  return (
    <Shell {...rest} list={list} track={track} role="radiogroup" required={required} field={name} handlers={handlers}>
      {options.map((option) => (
        <label key={option.value} className="anwyn-toggle-cell">
          <input
            type="radio"
            name={name ?? id}
            value={option.value}
            checked={option.value === now}
            disabled={disabled || option.disabled}
            required={required}
            aria-label={option.name}
            onChange={() => choose(option.value)}
          />
          {option.label}
        </label>
      ))}
      {/* The same words in the chosen ink, seen only through the mark. */}
      <div className="anwyn-toggle-mark" aria-hidden="true">
        {options.map((option) => (
          <span key={option.value} className="anwyn-toggle-cell">
            {option.label}
          </span>
        ))}
      </div>
    </Shell>
  );
}
