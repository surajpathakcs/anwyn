// A text and the names in it: how it's written down, and what an edit does to it. Pure.
import { goesOnAt } from "./letters";
import type { Mention } from "./types";

/** A name, and where it stands in the text, its trigger included. */
export interface Placed extends Mention {
  start: number;
  end: number;
}

export interface Note {
  /** As it's read: "Ask @Ana Reid". */
  text: string;
  /** In order. They never overlap. */
  names: readonly Placed[];
}

const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const anyOf = (triggers: readonly string[]): string =>
  [...triggers]
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map(literal)
    .join("|");

/** Reads "Ask @[Ana Reid](7)". A backslash goes before a "]", a ")" or a backslash inside the brackets. */
export function read(value: string, triggers: readonly string[]): Note {
  const any = anyOf(triggers);
  if (!any) return { text: value, names: [] };
  const names: Placed[] = [];
  let text = "";
  let done = 0;
  const bare = (part: string): string => part.replace(/\\([^])/g, "$1");
  // Either a mention, or a bracket someone typed after a trigger, which has a backslash more than it had.
  const found = new RegExp(
    `(${any})(?:\\[((?:\\\\[^]|[^\\]\\\\])+)\\]\\(((?:\\\\[^]|[^)\\\\])*)\\)|(\\\\+)(?=\\[))`,
    "g",
  );
  for (const match of value.matchAll(found)) {
    const [all, trigger, name, id, slashes] = match as (string | undefined)[];
    if (all === undefined || trigger === undefined) continue;
    text += value.slice(done, match.index);
    done = match.index + all.length;
    if (name === undefined) {
      text += trigger + (slashes ?? "").slice(1);
      continue;
    }
    const start = text.length;
    text += trigger + bare(name);
    names.push({ trigger, name: bare(name), id: bare(id ?? ""), start, end: text.length });
  }
  return { text: text + value.slice(done), names };
}

/** Writes it down, so that `read` gives the same again. */
export function write({ text, names }: Note, triggers: readonly string[]): string {
  const any = anyOf(triggers);
  // Words that only look like a mention mustn't come back as one.
  const plain = (part: string): string =>
    any ? part.replace(new RegExp(`(${any})(\\\\*)(?=\\[)`, "g"), "$1$2\\") : part;
  let value = "";
  let done = 0;
  for (const { trigger, name, id, start, end } of names) {
    value += plain(text.slice(done, start));
    value += `${trigger}[${name.replace(/[\]\\]/g, "\\$&")}](${id.replace(/[)\\]/g, "\\$&")})`;
    done = end;
  }
  return value + plain(text.slice(done));
}

/** The letters from `start` to `end` made way for `text`. */
export interface Edit {
  start: number;
  end: number;
  text: string;
}

/** What happened between `was` and `now`, whose caret is at `caret`. */
export function editOf(was: string, now: string, caret: number): Edit {
  const most = Math.min(was.length, now.length);
  // What follows the caret was there already.
  const rest = now.slice(caret);
  let tail = was.endsWith(rest) ? Math.min(rest.length, most) : 0;
  let head = 0;
  while (head < most - tail && was[head] === now[head]) head++;
  // Something else was put right, further back: what's the same behind it was there too.
  while (tail < most - head && was.at(-1 - tail) === now.at(-1 - tail)) tail++;
  return { start: head, end: was.length - tail, text: now.slice(head, now.length - tail) };
}

/** The names that are touched by an edit: it takes some of their letters, or puts others among them. */
export const touched = (names: readonly Placed[], { start, end }: Edit): Placed[] =>
  names.filter((name) => name.start < end && name.end > start && !(start === end && start === name.start));

/** The note after an edit. A name that was touched becomes plain words, and so does one that now reads as another. */
export function apply({ text, names }: Note, edit: Edit): Note {
  const gone = touched(names, edit);
  const by = edit.text.length - (edit.end - edit.start);
  const now = text.slice(0, edit.start) + edit.text + text.slice(edit.end);
  // "@Ana" with "bel" typed straight after it: whoever reads it thinks of someone else.
  gone.push(...names.filter(({ end }) => end === edit.start && goesOnAt(now, end)));
  return {
    text: now,
    names: names
      .filter((name) => !gone.includes(name))
      .map((name) => (name.start >= edit.end ? { ...name, start: name.start + by, end: name.end + by } : name)),
  };
}

/** Puts a name among the others, if its words are there. */
export function mention(note: Note, name: Placed): Note {
  if (note.text.slice(name.start, name.end) !== name.trigger + name.name) return note;
  return { ...note, names: [...note.names, name].sort((a, b) => a.start - b.start) };
}

/** The name an erasing key would go into from here, if any. */
export const nameBeside = (names: readonly Placed[], caret: number, way: "back" | "on"): Placed | undefined =>
  names.find(({ start, end }) => (way === "back" ? start < caret && caret <= end : start <= caret && caret < end));
