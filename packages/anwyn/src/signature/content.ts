// What is on the pad, and what undo and clear do to it. Pure.

import type { Stroke } from "./drawing";

interface Marks {
  strokes: readonly Stroke[];
  name: string;
}

export interface Content extends Marks {
  typing: boolean;
  /** What was last cleared, until something new is made. */
  kept: Marks | null;
}

export const BLANK: Content = { typing: false, strokes: [], name: "", kept: null };

/** Is there anything signed, in the way of signing that is showing? */
export const signed = (c: Content): boolean => (c.typing ? c.name.trim() !== "" : c.strokes.length > 0);

/** Whether what was cleared can come back into the way of signing that is showing. */
const cleared = (c: Content): boolean => !!c.kept && !signed(c) && (c.typing ? !!c.kept.name : !!c.kept.strokes.length);

export const canUndo = (c: Content): boolean => cleared(c) || (!c.typing && c.strokes.length > 0);

export const draw = (c: Content, stroke: Stroke): Content => ({ ...c, strokes: [...c.strokes, stroke], kept: null });

export const write = (c: Content, name: string): Content => ({ ...c, name, kept: null });

export const clear = (c: Content): Content => {
  if (!signed(c)) return c;
  const kept = { strokes: c.strokes, name: c.name };
  return c.typing ? { ...c, name: "", kept } : { ...c, strokes: [], kept };
};

export const undo = (c: Content): Content => {
  if (c.kept && cleared(c)) {
    return c.typing ? { ...c, name: c.kept.name, kept: null } : { ...c, strokes: c.kept.strokes, kept: null };
  }
  return canUndo(c) ? { ...c, strokes: c.strokes.slice(0, -1) } : c;
};
