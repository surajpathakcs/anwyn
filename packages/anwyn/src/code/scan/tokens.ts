import type { CodeToken, CodeTokenKind } from "../types";

/** Colours `start` to `end`. Calls go forwards; whatever they skip stays plain. */
export type Add = (start: number, end: number, kind?: CodeTokenKind) => void;

export type Scanner = (text: string, add: Add) => void;

export const SPACE = /\s+/y;
export const LINE_COMMENT = /\/\/[^\n]*/y;
export const BLOCK_COMMENT = /\/\*[^]*?(?:\*\/|$)/y;
export const QUOTED = /"[^"\\\n]*(?:\\[^][^"\\\n]*)*"?|'[^'\\\n]*(?:\\[^][^'\\\n]*)*'?/y;

/** What a sticky pattern finds at exactly this place. */
export function match(pattern: RegExp, text: string, at: number): string | undefined {
  pattern.lastIndex = at;
  return pattern.exec(text)?.[0];
}

/** The same scanner over a piece of a longer text. */
export function within(scanner: Scanner, text: string, start: number, end: number, add: Add): void {
  scanner(text.slice(start, end), (a, b, kind) => add(start + a, start + b, kind));
}

/** Gathers tokens line by line, joining neighbours of a kind. */
export function collect(text: string, scanner: Scanner): CodeToken[][] {
  let line: CodeToken[] = [];
  const lines = [line];
  let done = 0;

  const push = (part: string, kind?: CodeTokenKind): void => {
    if (!part) return;
    const last = line.at(-1);
    // Space has no colour of its own, so it rides along with what came before.
    if (last && (last.kind === kind || !part.trim())) last.text += part;
    else line.push(kind ? { text: part, kind } : { text: part });
  };
  const take = (end: number, kind?: CodeTokenKind): void => {
    if (end <= done) return;
    text
      .slice(done, end)
      .split("\n")
      .forEach((part, index) => {
        if (index > 0) lines.push((line = []));
        push(part, kind);
      });
    done = end;
  };

  scanner(text, (start, end, kind) => {
    take(start);
    take(end, kind);
  });
  take(text.length);
  return lines;
}
