import { useEffect, useRef, useState, type KeyboardEvent, type ReactElement } from "react";
import { FormValue, useFormValue } from "../internal/form-value";
import { useLatest } from "../internal/ref";
import { useEdges } from "../internal/use-edges";
import { defaultLabels } from "./labels";
import { useReveal } from "./reveal";
import { Shell } from "./shell";
import type { ManyProps } from "./types";
import { usePan } from "./use-pan";
import { flip, keyOf, stopOf, walk } from "./walk";

const none: readonly string[] = [];

/** Any of a few: buttons that are on or off, with one stop for the Tab key. */
export function Many({
  multiple,
  options,
  value,
  defaultValue = none,
  onValueChange,
  name,
  required = false,
  disabled = false,
  error,
  labels,
  ...rest
}: ManyProps): ReactElement {
  const list = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState(defaultValue);
  const [last, setLast] = useState<string | null>(null);
  const [missed, setMissed] = useState(false);
  // One whose option is gone isn't on, as with a radio that is gone.
  const on = (value ?? own).filter((one) => options.some((option) => option.value === one));
  const stop = stopOf(options, last, on);
  const pan = usePan();
  // Where it starts. Once someone is at work in it, it's theirs to scroll.
  const first = last === null ? options.findIndex((option) => on.includes(option.value)) : -1;
  useReveal(track, first, keyOf(options));
  useEdges(list, options.length);

  const put = (next: string[]): void => {
    setOwn(next);
    onValueChange?.(next);
  };
  const { ask, held } = useFormValue(on, (next) =>
    put(options.map((o) => o.value).filter((one) => next.includes(one))),
  );

  const back = useLatest(() => {
    setOwn(defaultValue);
    setMissed(false);
  });
  useEffect(() => {
    const form = list.current?.closest("form");
    const reset = (): void => back.current();
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, [back]);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const to = walk(event.key, stop, options, rtl);
    if (to === null) return;
    event.preventDefault();
    event.currentTarget.querySelectorAll("button")[to].focus();
  };

  return (
    <Shell
      {...rest}
      list={list}
      track={track}
      role="group"
      field={name}
      required={required}
      error={error ?? (missed && !on.length ? { ...defaultLabels, ...labels }.required : null)}
      handlers={{ onKeyDown, ...pan }}
      after={
        name === undefined ? null : (
          <FormValue
            {...held}
            multiple={multiple}
            name={name}
            required={required}
            disabled={disabled}
            onInvalid={(event) => {
              event.preventDefault(); // the browser would point its message at something nobody can see
              setMissed(true);
              track.current?.querySelector<HTMLElement>('button[tabindex="0"]')?.focus();
            }}
          />
        )
      }
    >
      {options.map((option, i) => (
        <button
          key={option.value}
          type="button"
          className="anwyn-toggle-cell"
          aria-pressed={on.includes(option.value)}
          aria-label={option.name}
          disabled={disabled || option.disabled}
          tabIndex={i === stop ? 0 : -1}
          onFocus={() => setLast(option.value)}
          onClick={() => {
            const next = flip(options, on, option.value);
            ask(next);
            put(next);
          }}
        >
          <span>{option.label}</span>
        </button>
      ))}
    </Shell>
  );
}
