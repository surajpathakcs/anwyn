// The keys of someone typing one word over another: selected, a breath, then letter by letter.
import { graphemes, isJoined } from "./letters";

export interface Key {
  /** When it happens, in seconds. */
  at: number;
  /** What stands there from then on. */
  text: string;
}
export interface Typing {
  /** The selection is drawn from the end to the start of the old word between these moments. */
  select: readonly [number, number];
  keys: readonly Key[];
  length: number;
}

/** The keys to the left and right on the keyboard. */
const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
export function neighbour(letter: string, random: () => number): string | null {
  const low = letter.toLowerCase();
  const row = ROWS.find((r) => r.includes(low));
  if (!row) return null;
  const i = row.indexOf(low);
  const near = [row[i - 1], row[i + 1]].filter(Boolean);
  const hit = near[Math.floor(random() * near.length)];
  return letter === low ? hit : hit.toUpperCase();
}

export function typingOf(from: string, to: string, random: () => number): Typing {
  const keys: Key[] = [];
  const letters = graphemes(to);
  const select = [0.1, from ? 0.34 + Math.min(0.16, from.length * 0.012) : 0.1] as const;
  let at = select[1] + 0.34;
  // One slip now and then, in a word long enough to slip in, never at its ends.
  const slip =
    letters.length > 4 && !isJoined(to) && random() < 0.34
      ? 1 + Math.floor(random() * (letters.length - 3))
      : Number.NaN;
  let text = "";
  letters.forEach((letter, i) => {
    if (i > 0) {
      const before = letters[i - 1];
      at += 0.075 + random() * 0.085;
      // The same key again is quick. After a space, the hand gathers itself.
      if (letter === before) at -= 0.03;
      if (!before.trim()) at += 0.09;
    }
    const wrong = i === slip ? neighbour(letter, random) : null;
    if (wrong && wrong !== letter) {
      keys.push({ at, text: text + wrong });
      at += 0.36;
      keys.push({ at, text });
      at += 0.2;
    }
    text += letter;
    keys.push({ at, text });
  });
  if (!letters.length) keys.push({ at, text: "" });
  return { select, keys, length: at + 0.12 };
}
