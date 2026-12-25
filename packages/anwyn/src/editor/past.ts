// Undo and redo. Old texts are kept whole: they share what didn't change, so that costs little and is always exact. Pure.
import type { State } from "./model";

/** Typing and erasing go on as one step. Anything else is a step of its own. */
export type Act = "type" | "erase" | "other";

export interface Past {
  /** Something was done to `was`. True if that began a new step. */
  add: (was: State, act: Act, now: number, isWord?: boolean) => boolean;
  /** The state before, in return for the one now. Null if there's none. */
  back: (now: State) => State | null;
  on: (now: State) => State | null;
  can: () => { back: boolean; on: boolean };
  /** The last step never was: the app wouldn't have it. */
  drop: () => void;
  /** The next thing is a step of its own. */
  rest: () => void;
  clear: () => void;
}

const MOST = 300;
/** A pause this long begins a new step (ms), and so does a new word when the step is this old. */
const PAUSE = 1000;
const LONG = 3000;

export function pastOf(): Past {
  let [before, ahead]: State[][] = [[], []];
  let going: { act: Act; at: number; since: number } | null = null;
  const step = (from: State[], to: State[], now: State): State | null => {
    going = null;
    const found = from.pop();
    if (!found) return null;
    to.push(now);
    return found;
  };
  return {
    add: (was, act, now, isWord = false) => {
      ahead = [];
      const goesOn =
        going !== null &&
        act !== "other" &&
        going.act === act &&
        now - going.at < PAUSE &&
        !(isWord && now - going.since > LONG);
      if (goesOn && going) {
        going.at = now;
        return false;
      }
      before.push(was);
      if (before.length > MOST) before.shift();
      going = { act, at: now, since: now };
      return true;
    },
    back: (now) => step(before, ahead, now),
    on: (now) => step(ahead, before, now),
    drop: () => {
      before.pop();
      going = null;
    },
    can: () => ({ back: before.length > 0, on: ahead.length > 0 }),
    rest: () => {
      going = null;
    },
    clear: () => {
      [before, ahead, going] = [[], [], null];
    },
  };
}
