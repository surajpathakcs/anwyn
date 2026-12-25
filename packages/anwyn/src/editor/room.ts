// What there is room for, when a text may only be so long. Pure.
import { lengthOf, sizeOf, sliceRuns, textOf, tidy, type Block, type Doc } from "./model";

/** As much of a text as there's room for, and never half a letter. */
export function cutTo(text: string, room: number): string {
  if (text.length <= room) return text;
  const part = text.slice(0, Math.max(0, room));
  return /[\uD800-\uDBFF]$/.test(part) ? part.slice(0, -1) : part;
}

/** The same for blocks. */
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
