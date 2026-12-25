// Where a place in a text is once the text is another: with the same words, if they're still there. Pure.
import { editOf } from "./edit";
import { isSame, sizeOf, textOf, within, type Doc, type Point, type Span } from "./model";

const linesOf = (doc: Doc): string => doc.map(textOf).join("\n");
const indexOf = (doc: Doc, { block, at }: Point): number =>
  doc.slice(0, block).reduce((sum, one) => sum + sizeOf(one) + 1, at);
function pointAt(doc: Doc, index: number): Point {
  let at = index;
  for (const [block, one] of doc.entries()) {
    if (at <= sizeOf(one)) return { block, at };
    at -= sizeOf(one) + 1;
  }
  return within(doc, { block: doc.length, at: 0 });
}

/** `isLost`: it was in the midst of what has changed. `isStart`: what's put in just there comes before it. */
function shift(was: string, now: string, at: number, isStart: boolean, caret: number): { at: number; isLost: boolean } {
  const { from, to, text } = editOf(was, now, caret);
  if (at < from || (at === from && !(isStart && from === to))) return { at, isLost: false };
  if (at >= to) return { at: at + now.length - was.length, isLost: false };
  return { at: isStart ? from + text.length : from, isLost: true };
}

/** `caret`: where it was after the change, if someone made it by hand. Then it's one change, in one place. */
export function trace(was: Doc, now: Doc, at: Point, isStart = false, caret?: Point): Point {
  const text = linesOf(now);
  const found = shift(linesOf(was), text, indexOf(was, at), isStart, caret ? indexOf(now, caret) : text.length);
  if (caret || !found.isLost) return pointAt(now, found.at);
  // More than one thing has changed: then it goes with the line that has most of its own left.
  const line = textOf(was[at.block]);
  let best = { block: at.block, kept: -1 };
  for (const [block, one] of now.entries()) {
    const { from, to } = editOf(line, textOf(one), sizeOf(one));
    const kept = from + line.length - to;
    const isNearer = Math.abs(block - at.block) < Math.abs(best.block - at.block);
    if (kept > best.kept || (kept === best.kept && isNearer)) best = { block, kept };
  }
  const own = textOf(now[best.block]);
  return { block: best.block, at: shift(line, own, at.at, isStart, own.length).at };
}

/** The same words, without what's written right before or after them. */
export function traceSpan({ from, to }: Span, was: Doc, now: Doc, caret: Point): Span {
  return { from: trace(was, now, from, !isSame(from, to), caret), to: trace(was, now, to, false, caret) };
}
