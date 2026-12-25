// What the keys mean. Pure.
import type { Kind, Mark } from "./model";

export type Order = { mark: Mark } | { kind: Kind } | { step: "back" | "on" } | "link" | null;

const MARKS: Record<string, Mark | undefined> = { b: "bold", i: "italic", u: "underline" };

interface Key {
  key: string;
  code: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}

/** On a Mac, Control with a letter moves the caret, and is left alone. */
export function orderOf({ key, code, ctrlKey, metaKey, shiftKey, altKey }: Key, isMac: boolean): Order {
  if (altKey || (isMac ? !metaKey || ctrlKey : !ctrlKey || metaKey)) return null;
  // On a keyboard with other letters, where the key is counts.
  const letter = /^[a-z]$/i.test(key) ? key.toLowerCase() : /^Key[A-Z]$/.test(code) ? code.slice(3).toLowerCase() : "";
  if (shiftKey) {
    if (letter === "z") return { step: "on" };
    if (letter === "x") return { mark: "strike" };
    if (code === "Digit7") return { kind: "ol" };
    return code === "Digit8" ? { kind: "ul" } : null;
  }
  const mark = MARKS[letter];
  if (mark) return { mark };
  if (letter === "k") return "link";
  if (letter === "z") return { step: "back" };
  return letter === "y" && !isMac ? { step: "on" } : null;
}
