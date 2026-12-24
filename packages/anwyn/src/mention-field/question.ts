// Whether a name is being asked for where the caret is. Pure.
import { beginsAt } from "./letters";
import type { Note } from "./note";

export interface Question {
  trigger: string;
  /** What's typed after it. */
  query: string;
  /** Where the trigger is. */
  start: number;
}

/** A trigger further back than this belongs to something else. */
const FAR = 40;

export function questionAt({ text, names }: Note, caret: number, triggers: readonly string[]): Question | null {
  const longest = [...triggers].filter(Boolean).sort((a, b) => b.length - a.length);
  const from = Math.max(0, caret - FAR, ...names.filter(({ start }) => start < caret).map(({ end }) => end));
  for (let at = caret - 1; at >= from; at--) {
    if (text[at] === "\n") return null;
    // The letter here may be the last of a longer one, as in "::".
    const trigger = longest.find((one) => text.slice(from, at + 1).endsWith(one));
    if (trigger === undefined) continue;
    const start = at + 1 - trigger.length;
    const query = text.slice(at + 1, caret);
    return beginsAt(text, start) && !/^\s/.test(query) ? { trigger, query, start } : null;
  }
  return null;
}
