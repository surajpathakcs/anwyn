// Where the calendar goes: under its field, or over it when there is more room there. Pure.
import { clamp } from "../internal/math";

/** Between the field and the calendar, and the calendar and the window's edge, in CSS pixels. */
const GAP = 8;

interface Measures {
  view: { width: number; height: number };
  field: { top: number; bottom: number; left: number; right: number };
  size: { width: number; height: number };
  rtl: boolean;
}

export function place({ view, field, size, rtl }: Measures): { left: number; top: number; above: boolean } {
  const under = view.height - field.bottom - 2 * GAP;
  const over = field.top - 2 * GAP;
  const above = size.height > under && over > under;
  const top = above ? field.top - GAP - size.height : field.bottom + GAP;
  const left = rtl ? field.right - size.width : field.left;
  return {
    left: clamp(left, GAP, Math.max(GAP, view.width - GAP - size.width)),
    top: clamp(top, GAP, Math.max(GAP, view.height - GAP - size.height)),
    above,
  };
}
