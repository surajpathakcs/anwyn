// The texts there have been, with their names. The browser undoes the text, and this says which names it had. No React.
import type { Note } from "./note";

/** More than anyone goes back through. */
const MOST = 400;

export interface Past {
  /** The text has changed by being edited. */
  add: (was: Note, next: Note) => void;
  /** The browser went back, or on again, to this text. Undefined if it was never here. */
  find: (text: string, way: "back" | "on") => Note | undefined;
  clear: () => void;
}

export function pastOf(): Past {
  let all: Note[] = [];
  /** Which of them is the text now. */
  let at = -1;
  return {
    add: (was, next) => {
      all = all.slice(0, at + 1);
      // It may have been given by the app since.
      if (all.at(-1)?.text !== was.text) all.push(was);
      all = [...all, next].slice(-MOST);
      at = all.length - 1;
    },
    find: (text, way) => {
      // The browser takes several letters at once, so it isn't always the next one. The same text may come twice.
      const step = way === "back" ? -1 : 1;
      for (let index = at + step; index >= 0 && index < all.length; index += step) {
        if (all[index].text !== text) continue;
        at = index;
        return all[index];
      }
      return undefined;
    },
    clear: () => {
      all = [];
      at = -1;
    },
  };
}
