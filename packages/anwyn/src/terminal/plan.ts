// When everything happens: typed at a person's pace, printed at a machine's. Pure, in ms from the start.
import { hash32, mulberry32 } from "../internal/math";
import type { TerminalStep } from "./types";

/** Between two keys, about, and the longest it may take to type one line. */
const KEY = 58;
const LONGEST = 2400;
/** Before the first key, before the ones after that, and from the last key to the return. */
const FIRST = 550;
const THINK = 620;
const RETURN = 280;
const PRINT = 320;

export interface Beat {
  /** When its line shows. */
  shows: number;
  /** When each letter is typed. Empty for what is printed. */
  keys: readonly number[];
  /** When the next one's turn comes. */
  ends: number;
}
/** Whose turn it is, and how much of it is typed. After the last, `step` is how many there are. */
export interface Place {
  step: number;
  shows: boolean;
  typed: number;
}

export const lettersOf = (text: string): string[] => Array.from(text);
export const typedIn = (step: TerminalStep): string => ("run" in step ? step.run : "ask" in step ? step.answer : "");

/** The same hand for the same words: quick inside a word, a breath before the next, never quite even. */
function type(text: string, from: number): number[] {
  const chance = mulberry32(hash32(text));
  const letters = lettersOf(text);
  let at = 0;
  const keys = letters.map((letter, i) => {
    if (i > 0) {
      const before = letters[i - 1];
      const pause = before === " " ? 1.7 : /[^\p{L}\p{N}]/u.test(letter) ? 1.45 : letter === before ? 0.7 : 1;
      at += KEY * pause * (0.6 + chance() * 0.8);
    }
    return at;
  });
  const pace = Math.min(1, LONGEST / (at || 1));
  return keys.map((key) => Math.round(from + key * pace));
}

export function planOf(steps: readonly TerminalStep[]): Beat[] {
  let now = 0;
  return steps.map((step, i) => {
    if ("out" in step) {
      const shows = now + Math.max(0, step.after ?? PRINT);
      now = shows;
      return { shows, keys: [], ends: now };
    }
    const shows = "ask" in step ? now + PRINT : now;
    const keys = type(typedIn(step), shows + (i === 0 ? FIRST : THINK));
    now = (keys.at(-1) ?? shows) + RETURN;
    return { shows, keys, ends: now };
  });
}

export function placeAt(plan: readonly Beat[], ms: number): Place {
  const step = plan.findIndex(({ ends }) => ends > ms);
  if (step < 0) return { step: plan.length, shows: false, typed: 0 };
  const { shows, keys } = plan[step];
  return { step, shows: shows <= ms, typed: keys.filter((key) => key <= ms).length };
}

/** When something next changes after `ms`. Null when it's over. */
export function nextAfter(plan: readonly Beat[], ms: number): number | null {
  for (const { shows, keys, ends } of plan) {
    if (ends <= ms) continue;
    if (shows > ms) return shows;
    return keys.find((key) => key > ms) ?? ends;
  }
  return null;
}
