// Which option a key or a finger comes to. Pure.
import { moveTo } from "../internal/tab-keys";

interface Option {
  value: string;
  disabled?: boolean;
}

/** The same for the same options in the same order. */
export const keyOf = (options: readonly Option[]): string => JSON.stringify(options.map((option) => option.value));

/** The index `key` walks to, past the disabled ones and round the ends, or null if it isn't a walking key. */
export function walk(key: string, at: number, options: readonly Option[], rtl: boolean): number | null {
  const open = options.flatMap((option, i) => (option.disabled ? [] : [i]));
  const to = moveTo(key, open.indexOf(at), open.length, rtl);
  return to === null || !open.length ? null : open[to];
}

/** The one option the Tab key stops at: where it last was, else the first that's on, else the first. */
export function stopOf(options: readonly Option[], last: string | null, on: readonly string[]): number {
  const find = (is: (value: string) => boolean): number =>
    options.findIndex((option) => !option.disabled && is(option.value));
  return (
    [find((value) => value === last), find((value) => on.includes(value)), find(() => true)].find((i) => i >= 0) ?? -1
  );
}

/** `on` with one more or one less, in the order of the options. */
export function flip(options: readonly Option[], on: readonly string[], value: string): string[] {
  const place = (one: string): number => options.findIndex((option) => option.value === one);
  const next = on.includes(value) ? on.filter((one) => one !== value) : [...on, value];
  return next.sort((a, b) => place(a) - place(b));
}

interface Span {
  left: number;
  right: number;
}

/** The nearest span to `x` that can be chosen, or -1. */
export function nearest(spans: readonly (Span | null)[], x: number): number {
  let best = -1;
  let least = Infinity;
  spans.forEach((span, i) => {
    if (!span) return;
    const far = Math.max(span.left - x, 0, x - span.right);
    if (far >= least) return;
    best = i;
    least = far;
  });
  return best;
}
