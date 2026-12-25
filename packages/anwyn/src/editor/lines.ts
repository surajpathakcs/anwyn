// The spaces and line breaks of one block, as a browser would show them. Pure.
import { sliceRuns, textOf, tidyRuns, trimEnd, type Run } from "./model";

export interface Piece extends Run {
  /** A <br>, rather than text. */
  isBreak?: boolean;
  /** Every space in it counts, as in <pre>. */
  isFirm?: boolean;
}

const trimRuns = (runs: Run[]): void => {
  for (let last = runs.at(-1); last; last = runs.at(-1)) {
    const text = trimEnd(last.text, " ");
    if (text === last.text) return;
    if (text !== "") runs[runs.length - 1] = { ...last, text };
    else runs.pop();
    if (text !== "") return;
  }
};

/** Spaces that Word and browsers write so as not to lose them are only spaces. One that holds two words together stays. */
export const loosen = (text: string): string => text.replace(/(?<=^|[ \n\u00a0])\u00a0|\u00a0(?=[ \n\u00a0]|$)/g, " ");

function loosenRuns(runs: readonly Run[]): Run[] {
  const text = loosen(textOf({ runs }));
  let at = 0;
  return runs.map((run) => ({ ...run, text: text.slice(at, (at += run.text.length)) }));
}

const isEmpty = (runs: readonly Run[]): boolean => textOf({ runs }).trim() === "";

/** `isLoose`: text that isn't in a paragraph. An empty line in it parts two. */
export function linesOf(
  pieces: readonly Piece[],
  { isCode, isLoose, asIs }: { isCode: boolean; isLoose: boolean; asIs: boolean },
): Run[][] {
  const out: Run[] = [];
  const isBroken = pieces.at(-1)?.isBreak === true;
  for (const { text: own, marks, link, isBreak, isFirm } of pieces) {
    let text = own;
    const last = out.at(-1)?.text.at(-1);
    if (isBreak && !asIs && !isCode) trimRuns(out);
    if (!isBreak && !isFirm && (last === undefined || last === " " || last === "\n")) text = text.replace(/^ /, "");
    if (text) out.push(isBreak ? { text, marks: [], link: null } : { text, marks, link });
  }
  // The last <br> only gives the line before it its height.
  const runs = isBroken ? sliceRuns(out, 0, textOf({ runs: out }).length - 1) : out;
  if (asIs || isCode) return [tidyRuns(runs)];
  if (!isLoose) {
    const kept = loosenRuns(runs);
    trimRuns(kept);
    return [isEmpty(kept) ? [] : tidyRuns(kept)];
  }

  if (isEmpty(out)) return pieces.filter(({ isBreak }) => isBreak).map(() => []);
  const parts: Run[][] = [];
  const text = textOf({ runs });
  let from = 0;
  for (const gap of text.matchAll(/\n\s*\n/g)) {
    parts.push(sliceRuns(runs, from, gap.index));
    from = gap.index + gap[0].length;
  }
  parts.push(sliceRuns(runs, from));
  return parts.map((part) => {
    const kept = loosenRuns(part);
    trimRuns(kept);
    return tidyRuns(kept);
  });
}
