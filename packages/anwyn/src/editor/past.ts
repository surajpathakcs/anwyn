// Undo and redo. Old texts are kept whole: they share what didn't change, so that costs little and is always exact. Pure.
import type { State } from "./model";

/** Typing and erasing go on as one step. Anything else is a step of its own. */
export type Act = "type" | "erase" | "other";

/** Never changed in place, so they can be kept. */
export interface Steps {
  before: readonly State[];
  ahead: readonly State[];
}

export interface Past {
  /** Something was done to `was`. True if that began a new step. */
  add: (was: State, act: Act, now: number, isWord?: boolean) => boolean;
  /** The state before, in return for the one now. Null if there's none. */
  back: (now: State) => State | null;
  on: (now: State) => State | null;
  can: () => { back: boolean; on: boolean };
  /** All of it as it is, and back to that. */
  save: () => Steps;
  load: (steps: Steps) => void;
  /** The next thing is a step of its own. */
  rest: () => void;
  clear: () => void;
}

const MOST = 300;
/** A pause this long begins a new step (ms), and so does a new word when the step is this old. */
const PAUSE = 1000;
const LONG = 3000;

export function pastOf(): Past {
  let steps: Steps = { before: [], ahead: [] };
  let going: { act: Act; at: number; since: number } | null = null;
  return {
    add: (was, act, now, isWord = false) => {
      const goesOn =
        going !== null &&
        act !== "other" &&
        going.act === act &&
        now - going.at < PAUSE &&
        !(isWord && now - going.since > LONG);
      if (goesOn && going) {
        going.at = now;
        steps = { ...steps, ahead: [] };
        return false;
      }
      steps = { before: [...steps.before, was].slice(-MOST), ahead: [] };
      going = { act, at: now, since: now };
      return true;
    },
    back: (now) => {
      going = null;
      const found = steps.before.at(-1) ?? null;
      if (found) steps = { before: steps.before.slice(0, -1), ahead: [...steps.ahead, now] };
      return found;
    },
    on: (now) => {
      going = null;
      const found = steps.ahead.at(-1) ?? null;
      if (found) steps = { before: [...steps.before, now], ahead: steps.ahead.slice(0, -1) };
      return found;
    },
    save: () => steps,
    load: (was) => {
      steps = was;
      going = null;
    },
    can: () => ({ back: steps.before.length > 0, on: steps.ahead.length > 0 }),
    rest: () => {
      going = null;
    },
    clear: () => {
      steps = { before: [], ahead: [] };
      going = null;
    },
  };
}
