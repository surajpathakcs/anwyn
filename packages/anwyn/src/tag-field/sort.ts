// Cuts typed or pasted text into tags, and sorts what can be taken from what can't. Pure.

/** The same mark on other keyboards. */
const KIN: Record<string, string> = { ",": "，、،", ";": "；؛" };

/** The characters that end a tag while typing. */
export const marksOf = (separators: readonly string[]): string =>
  separators
    .filter((one) => one.length === 1)
    .map((one) => one + (KIN[one] ?? ""))
    .join("");

/** The ones that end a tag in something pasted: lines and the cells of a table too, and ";" wherever "," does. */
export const pastedMarksOf = (separators: readonly string[]): string =>
  `${marksOf(separators)}\n\r\t${separators.includes(",") ? `;${KIN[";"]}` : ""}`;

export const countMarks = (text: string, marks: string): number =>
  Array.from(text).filter((char) => marks.includes(char)).length;

/** Cuts the text at every mark, but not inside quotes: `"Reid, Ana" <ana@example.com>` is one. */
export function cut(text: string, marks: string): string[] {
  const pieces: string[] = [];
  let piece = "";
  for (let i = 0; i < text.length; i++) {
    const quoted = text[i] === '"' && piece.trim() === "" ? /^"[^"\n]*"/.exec(text.slice(i))?.[0] : undefined;
    if (quoted) {
      piece += quoted;
      i += quoted.length - 1;
    } else if (marks.includes(text[i])) {
      pieces.push(piece);
      piece = "";
    } else piece += text[i];
  }
  return [...pieces, piece];
}

interface Rules {
  /** The tags already there. */
  tags: readonly string[];
  max?: number;
  check?: (tag: string) => string | { error: string };
  duplicates: boolean;
  /** Why not, when there are `max` already. */
  full: (max: number) => string;
}

export interface Sorted {
  /** What can be taken, tidied. */
  added: string[];
  /** What's there already, as it's written there. */
  twice: string[];
  /** What can't be taken, as it was typed. */
  left: string[];
  /** What's wrong with the first of those. */
  error: string | null;
}

const tidy = (text: string): string => text.trim().replace(/\s+/g, " ");

export function sort(pieces: readonly string[], { tags, max = Infinity, check, duplicates, full }: Rules): Sorted {
  const out: Sorted = { added: [], twice: [], left: [], error: null };
  const refuse = (piece: string, error: string): void => {
    out.left.push(piece);
    out.error ??= error;
  };
  for (const piece of pieces.map(tidy)) {
    if (piece === "") continue;
    const checked = check ? check(piece) : piece;
    if (typeof checked !== "string") {
      refuse(piece, checked.error);
      continue;
    }
    const twin = [...tags, ...out.added].find((tag) => tag.toLowerCase() === checked.toLowerCase());
    if (checked === "") continue;
    if (!duplicates && twin !== undefined) out.twice.push(twin);
    else if (tags.length + out.added.length >= max) refuse(piece, full(max));
    else out.added.push(checked);
  }
  return out;
}
