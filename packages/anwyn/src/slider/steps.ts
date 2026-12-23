// Where a value may stand on a slider. Pure: no DOM.

export interface Scale {
  min: number;
  max: number;
  step: number;
}

const decimals = (n: number): number => {
  const [digits, power = "0"] = String(n).split("e");
  return Math.max(0, (digits.split(".")[1]?.length ?? 0) - Number(power));
};

/** The nearest step counted from `min`, inside the ends, without float dust such as 0.30000000000000004. */
export function snap(value: number, { min, max, step }: Scale): number {
  const size = step > 0 ? step : 1;
  const places = Math.min(20, Math.max(decimals(size), decimals(min)));
  // The last step may fall short of `max`, as it does for a native range.
  const last = Math.floor((max - min) / size + 1e-9);
  const count = Math.min(last, Math.max(0, Math.round((value - min) / size)));
  return Number((min + count * size).toFixed(places));
}

export const fraction = (value: number, { min, max }: Scale): number =>
  max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0;

/** Which thumb a press at `value` should call. Two in one place are told apart by the side pressed. */
export function nearest(values: readonly number[], value: number): number {
  if (values.length < 2) return 0;
  const [low, high] = values;
  if (low === high) return value > low ? 1 : 0;
  return Math.abs(value - low) <= Math.abs(value - high) ? 0 : 1;
}

/** Moves one thumb, keeping `gap` between it and the other. */
export function move(values: readonly number[], index: number, to: number, scale: Scale, gap = 0): number[] {
  const next = [...values];
  let at = snap(to, scale);
  if (values.length === 2) {
    const side = index === 0 ? -1 : 1;
    const other = values[1 - index];
    let limit = snap(other + side * gap, scale);
    // The nearest step may be inside the gap: take the one beyond it.
    if (side * (limit - other) < gap - 1e-9) limit = snap(limit + side * scale.step, scale);
    at = index === 0 ? Math.min(at, limit) : Math.max(at, limit);
  }
  next[index] = at;
  return next;
}

/** A mark within `reach` of the value draws it in. */
export function pull(value: number, marks: readonly number[], reach: number): number {
  const near = marks.find((mark) => Math.abs(mark - value) <= reach);
  return near ?? value;
}

/** How far past an end the track gives: less and less, never more than `most`. */
export const give = (past: number, most: number): number => (past * most) / (Math.abs(past) + most * 3) || 0;

/** How far each of two labels must move away from the other so they don't overlap. */
export const apart = (distance: number, first: number, second: number, gap: number): number =>
  Math.max(0, (first + second) / 2 + gap - distance) / 2;
