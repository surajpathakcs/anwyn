// Finding a row by typing the start of it. Pure.

/** What a row needs to be found by its first letters. */
export interface Named {
  label: string;
  disabled?: boolean;
}

/** How long typed letters count as one word, in milliseconds. */
const MEMORY = 600;

export interface Typed {
  text: string;
  /** When the last letter came, in milliseconds. */
  time: number;
}

export const isTyping = (typed: Typed, now: number): boolean => typed.text !== "" && now - typed.time < MEMORY;

/** What has been typed once `letter` is added: a longer word, or a new one after a pause. */
export const type = (typed: Typed, letter: string, now: number): Typed => ({
  text: isTyping(typed, now) ? typed.text + letter : letter,
  time: now,
});

/** Without capitals or accents. */
const plain = (text: string): string => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** The row that starts with `text`, looking down from `at` and round, or null. The same letter again goes on to the next. */
export function find(options: readonly Named[], text: string, at: number): number | null {
  const letters = Array.from(plain(text));
  const repeated = letters.every((letter) => letter === letters[0]);
  const start = repeated ? letters[0] : letters.join("");
  // A longer word may still mean the row it's on.
  const from = Math.max(0, repeated ? at + 1 : at);
  for (let i = 0; i < options.length; i++) {
    const index = (from + i) % options.length;
    if (!options[index].disabled && plain(options[index].label).startsWith(start)) return index;
  }
  return null;
}
