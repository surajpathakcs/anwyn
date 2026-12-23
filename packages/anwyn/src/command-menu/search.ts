// Finding commands by what's typed. Pure: no DOM.
import type { Command } from "./types";

/** Where in a label the match is, as [from, to) pairs in order. */
export type Marks = readonly (readonly [number, number])[];
export interface Found {
  command: Command;
  marks: Marks;
}
export interface Group {
  name: string | undefined;
  found: Found[];
}

/** Lower case and without accents, character by character, so places in it are places in the original. */
const plain = (text: string): string =>
  Array.from(text, (c) => {
    const bare = c.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    return bare.length === c.length ? bare : c;
  }).join("");

const isWordStart = (text: string, at: number): boolean => at === 0 || !/[\p{L}\p{N}]/u.test(text[at - 1]);

interface Fit {
  score: number;
  marks: [number, number][];
}

/** How well one typed word fits a label, and where. Null if it doesn't. */
function fit(word: string, label: string): Fit | null {
  let within = -1;
  for (let at = label.indexOf(word); at >= 0; at = label.indexOf(word, at + 1)) {
    if (isWordStart(label, at)) return { score: at === 0 ? 5 : 4, marks: [[at, at + word.length]] };
    if (within < 0) within = at;
  }
  if (within >= 0) return { score: 2, marks: [[within, within + word.length]] };

  // Initials: "pt" for "Page transition".
  const marks: [number, number][] = [];
  let next = 0;
  for (let i = 0; i < label.length && next < word.length; i++)
    if (label[i] === word[next] && isWordStart(label, i)) {
      marks.push([i, i + 1]);
      next++;
    }
  if (next === word.length && word.length > 1) return { score: 3, marks };
  return word.length > 2 ? fitLoosely(word, label) : null;
}

/** The typed letters in order within one word, so "buton" and "btn" both find "Button". */
function fitLoosely(word: string, label: string): Fit | null {
  for (let start = 0; start < label.length; start++) {
    if (label[start] !== word[0] || !isWordStart(label, start)) continue;
    const marks: [number, number][] = [];
    for (let i = start; i < label.length && marks.length < word.length; i++) {
      if (i > start && isWordStart(label, i)) break;
      if (label[i] === word[marks.length]) marks.push([i, i + 1]);
    }
    if (marks.length === word.length) return { score: 1.5, marks };
  }
  return null;
}

/** Every word typed has to be found, in the label or the keywords. */
function match(words: readonly string[], command: Command): { score: number; marks: Marks } | null {
  const label = plain(command.label);
  const keywords = plain(`${command.keywords ?? ""} ${command.group ?? ""}`);
  let score = 0;
  const marks: [number, number][] = [];
  for (const word of words) {
    const inLabel = fit(word, label);
    if (inLabel) marks.push(...inLabel.marks);
    else if (!keywords.includes(word)) return null;
    score += inLabel?.score ?? 1;
  }
  return { score, marks: merge(marks) };
}

function merge(marks: [number, number][]): Marks {
  const merged: [number, number][] = [];
  for (const [from, to] of marks.sort((a, b) => a[0] - b[0])) {
    const last = merged.at(-1);
    if (last && from <= last[1]) last[1] = Math.max(last[1], to);
    else merged.push([from, to]);
  }
  return merged;
}

/** The commands that fit, best first within their groups, and the group with the best of all first. */
export function search(commands: readonly Command[], typed: string): Group[] {
  const words = plain(typed).split(/\s+/).filter(Boolean);
  const scored = commands
    .map((command) => ({ command, ...(match(words, command) ?? { score: -1, marks: [] }) }))
    .filter(({ score }) => score >= 0)
    .sort((a, b) => b.score - a.score); // stable, so equals keep the order they were given in
  const groups = new Map<string | undefined, Found[]>();
  for (const { command, marks } of scored) {
    const found = groups.get(command.group) ?? [];
    groups.set(command.group, [...found, { command, marks }]);
  }
  return Array.from(groups, ([name, found]) => ({ name, found }));
}

/** Cuts a label into pieces, those that matched and those between them. */
export function pieces(label: string, marks: Marks): { text: string; matched: boolean }[] {
  const cuts = [0, ...marks.flat(), label.length];
  return cuts
    .slice(1)
    .map((to, i) => ({ text: label.slice(cuts[i], to), matched: i % 2 === 1 }))
    .filter(({ text }) => text !== "");
}
