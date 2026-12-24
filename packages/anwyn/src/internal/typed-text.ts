// Text that is written with more in it than was typed: spaces in a phone number, dashes in a sort code. Works out what
// an edit did to the characters typed, so the caret can keep its place among them. Pure.
//
// It goes by the text before and after and where the caret ended up, never by which key it was: phones put in whole
// words, and don't say.

/** What a field shows, and where in it each typed character stands. */
export interface Written {
  text: string;
  from: readonly number[];
  to: readonly number[];
  /** Where the first one goes, if that isn't where the first one is. */
  first?: number;
}

/** The typed characters from `start` to `end` made way for `text`. */
export interface Edit {
  start: number;
  end: number;
  text: string;
}

/** Which way a single erasing key went, when that's known. */
export type Erased = "back" | "forward" | null;

/** Puts typed characters and everything else together, keeping count of where each typed one stands. */
export function writer(): { type: (char: string) => void; add: (rest: string) => void; done: () => Written } {
  let text = "";
  const from: number[] = [];
  const to: number[] = [];
  return {
    type: (char) => {
      from.push(text.length);
      text += char;
      to.push(text.length);
    },
    add: (rest) => {
      text += rest;
    },
    done: () => ({ text, from, to }),
  };
}

/** The digit it is, "0" to "9", in whatever script or width it was typed. Null if it's none. */
export function digitOf(char: string): string | null {
  const isDigit = (code: number): boolean => /^\p{Nd}$/u.test(String.fromCodePoint(code));
  const code = char.codePointAt(0) ?? 0;
  if (Array.from(char).length !== 1 || !isDigit(code)) return null;
  // They come in tens, from a zero whose neighbour before is no digit, save in mathematics, where five tens touch.
  if (code >= 0x1d7ce && code <= 0x1d7ff) return String((code - 0x1d7ce) % 10);
  let zero = code;
  while (code - zero < 9 && isDigit(zero - 1)) zero--;
  return String(code - zero);
}

/** What happened between `was` and `now`, whose caret is at `caret`. */
export function editOf(was: Written, now: string, caret: number, erased: Erased = null): Edit {
  const before = was.text;
  const typed = was.from.length;
  // What's new ends at the caret, so what follows it was there already. If it wasn't, all of it is new.
  const rest = now.slice(caret);
  const tail = before.endsWith(rest) ? rest.length : 0;
  const most = Math.min(before.length - tail, now.length - tail);
  let head = 0;
  while (head < most && before[head] === now[head]) head++;

  const stop = before.length - tail;
  let start = was.to.filter((at) => at <= head).length;
  let end = Math.max(start, typed - was.from.filter((at) => at >= stop).length);
  const text = now.slice(head, now.length - tail);
  // Only something we wrote went. The key was meant for the typed character beyond it.
  if (text === "" && start === end && stop > head) {
    if (erased === "back") start = Math.max(0, start - 1);
    else if (erased === "forward") end = Math.min(typed, end + 1);
  }
  return { start, end, text };
}

/** Where the caret goes to stand after the first `count` typed characters. */
export function caretOf({ text, from, to, first }: Written, count: number): number {
  if (from.length === 0) return text.length;
  return count <= 0 ? (first ?? from[0]) : to[Math.min(count, to.length) - 1];
}

/** How many typed characters are before the caret. */
export const countBefore = ({ to }: Written, caret: number): number => to.filter((at) => at <= caret).length;

/** A state to go back to, and how many typed characters the caret stood after. */
export interface Moment<T> {
  state: T;
  caret: number;
}
/** What can be undone and done again. A browser forgets its own when the text is written for it. */
export interface Past<T> {
  back: readonly Moment<T>[];
  on: readonly Moment<T>[];
  /** The run of typing or erasing that is still going on, and where its caret is. */
  run: { kind: string; caret: number } | null;
}

/** More steps than anyone goes back. */
const MOST = 100;

export const noPast: Past<never> = { back: [], on: [], run: null };

/** Remembers how it was before an edit. A run of the same `kind` is undone as one; null is always a step of its own. */
export function remember<T>(past: Past<T>, was: Moment<T>, kind: string | null, caret: number): Past<T> {
  const goesOn = kind !== null && past.run?.kind === kind && past.run.caret === was.caret;
  return {
    back: goesOn ? past.back : [...past.back, was].slice(-MOST),
    on: [],
    run: kind === null ? null : { kind, caret },
  };
}

/** A step back, or on again, from `now`. Null if there is none. */
export function travel<T>(past: Past<T>, now: Moment<T>, way: "back" | "on"): { past: Past<T>; to: Moment<T> } | null {
  const to = past[way].at(-1);
  if (!to) return null;
  const left = past[way].slice(0, -1);
  const next = way === "back" ? { back: left, on: [...past.on, now] } : { back: [...past.back, now], on: left };
  return { past: { ...next, run: null }, to };
}
