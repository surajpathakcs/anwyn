// Where the picker goes beside its field. Pure.
import { clamp } from "../internal/math";

/** The least room to the edge of the window, and between the field and the picker (px). */
const SPARE = 8;

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}
interface Size {
  width: number;
  height: number;
}

/** Under the field, lined up with its start; above it when there's more room there. `room` is the tallest it may be. */
export function place(
  field: Box,
  size: Size,
  view: Size,
  rtl: boolean,
): { left: number; top: number; above: boolean; room: number } {
  const under = view.height - field.top - field.height - 2 * SPARE;
  const over = field.top - 2 * SPARE;
  const above = size.height > under && over > under;
  // With hardly any room on either side it lies over the field instead.
  const room = Math.min(view.height - 2 * SPARE, Math.max(above ? over : under, 240));
  const height = Math.min(size.height, room);
  const inside = (at: number, length: number, limit: number): number =>
    clamp(at, SPARE, Math.max(SPARE, limit - SPARE - length));
  return {
    left: inside(rtl ? field.left + field.width - size.width : field.left, size.width, view.width),
    top: inside(above ? field.top - SPARE - height : field.top + field.height + SPARE, height, view.height),
    above,
    room,
  };
}
