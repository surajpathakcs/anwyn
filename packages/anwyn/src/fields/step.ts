// The arithmetic of a number field, without floating dust.

/** How many places come after the point, also for numbers written as 1e-7. */
export function decimals(n: number): number {
  const [digits = "", power = "0"] = String(n).split("e");
  return Math.max(0, (digits.split(".")[1]?.length ?? 0) - Number(power));
}

export function clamp(n: number, min = -Infinity, max = Infinity): number {
  return Math.min(max, Math.max(min, n));
}

/** `count` steps from `value`, held in the limits. An empty field starts at zero, or as near as the limits allow. */
export function stepped(value: number | null, count: number, step: number, min?: number, max?: number): number {
  if (value === null) return clamp(0, min, max);
  const places = Math.min(100, Math.max(decimals(value), decimals(step)));
  // Never -0, which would be written "-0".
  return clamp(Number((value + count * step).toFixed(places)) || 0, min, max);
}
