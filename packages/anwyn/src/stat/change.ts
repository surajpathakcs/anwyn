// From two figures, which way it went, by how much, and whether that's good. Pure.

export interface Change {
  way: "up" | "down" | "same";
  tone: "good" | "bad" | "plain";
  /** How far, written. Empty when it didn't move. */
  by: string;
}

export function changeOf(
  value: number,
  was: number,
  format: Intl.NumberFormat,
  points: string,
  better?: "up" | "down",
): Change | null {
  if (!Number.isFinite(value) || !Number.isFinite(was)) return null;
  // Figures that are written the same haven't changed, as far as anyone can see.
  if (format.format(value) === format.format(was)) return { way: "same", tone: "plain", by: "" };
  const way = value > was ? "up" : "down";
  const { locale, style } = format.resolvedOptions();
  const far = Math.abs(value - was);
  const short = (n: number, options: Intl.NumberFormatOptions = {}): string => {
    const to = new Intl.NumberFormat(locale, { maximumFractionDigits: 1, ...options });
    const least = options.style === "percent" ? 0.001 : 0.1;
    return n < least / 2 ? `<${to.format(least)}` : to.format(n);
  };
  let by: string;
  if (style === "percent") by = `${short(far * 100)} ${points}`;
  // No share of nothing, or of a figure on the other side of it: the difference itself then.
  else if (was === 0 || Math.sign(value) * Math.sign(was) < 0) by = format.format(far);
  else by = short(far / Math.abs(was), { style: "percent" });
  return { way, by, tone: better === undefined ? "plain" : better === way ? "good" : "bad" };
}
