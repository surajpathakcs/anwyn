// Whether the list goes under the field or over it, and how much room it has there. Pure.

/** Between the field and the list, and from the list to the edge of the window, in CSS pixels. */
export const GAP = 6;
const SPARE = 8;

export interface Place {
  above: boolean;
  room: number;
}

/** Under, unless it doesn't fit there and there's more room over. */
export function place(field: { top: number; bottom: number }, height: number, view: number): Place {
  const under = Math.max(0, view - field.bottom - GAP - SPARE);
  const over = Math.max(0, field.top - GAP - SPARE);
  const above = height > under && over > under;
  return { above, room: above ? over : under };
}
