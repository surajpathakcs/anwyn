// Gives every line of the code an identity that it keeps while the code around it changes.
import { useState } from "react";
import { matchLines, worthMoving } from "./match";

export interface Lines {
  /** The text they were made from, and the file it's in. */
  text: string;
  file: number;
  /** One for each line. A line that stayed has the one it had. */
  ids: readonly number[];
  /** How they came to be: moved from the last ones, or put in their place. */
  how: "move" | "swap";
}

const count = (text: string): number => text.split("\n").length;

function next(was: Lines, text: string, file: number): Lines {
  let free = Math.max(-1, ...was.ids) + 1;
  const before = was.text.split("\n");
  const after = text.split("\n");
  // Another file isn't an edit of this one.
  if (file === was.file) {
    const from = matchLines(before, after);
    if (worthMoving(before, after, from))
      return { text, file, how: "move", ids: from.map((at) => (at < 0 ? free++ : was.ids[at])) };
  }
  return { text, file, how: "swap", ids: after.map(() => free++) };
}

export function useLines(text: string, file: number): Lines {
  const [lines, setLines] = useState<Lines>(() => ({
    text,
    file,
    how: "swap",
    ids: Array.from({ length: count(text) }, (_, i) => i),
  }));
  if (lines.text === text && lines.file === file) return lines;
  const now = next(lines, text, file);
  setLines(now);
  return now;
}
