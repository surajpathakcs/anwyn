// What there is room for, when a text may only be so long. Pure.
import {
  isCaret,
  lengthOf,
  sizeOf,
  sliceRuns,
  textOf,
  tidy,
  type Block,
  type Doc,
  type Span,
  type State,
} from "./model";

/** As much of a text as there's room for, and never half a letter. */
export function cutTo(text: string, room: number): string {
  if (text.length <= room) return text;
  const part = text.slice(0, Math.max(0, room));
  return /[\uD800-\uDBFF]$/.test(part) ? part.slice(0, -1) : part;
}

/** What was written before the caret that there was no room for, if any. */
export function overOf({ doc, sel }: State, most: number): Span | null {
  const over = lengthOf(doc) - most;
  const { block, at } = sel.focus;
  return over > 0 && isCaret(sel) ? { from: { block, at: Math.max(0, at - over) }, to: sel.focus } : null;
}

/** As much of these blocks as there is room for. */
export function fit(blocks: Doc, room: number): Doc {
  if (lengthOf(blocks) <= room) return blocks;
  const out: Block[] = [];
  let left = Math.max(0, room);
  for (const one of blocks) {
    const size = cutTo(textOf(one), left).length;
    if (size === 0 && sizeOf(one) > 0) break;
    out.push({ ...one, runs: sliceRuns(one.runs, 0, size) });
    left -= size;
    if (size < sizeOf(one)) break;
  }
  return tidy(out);
}
