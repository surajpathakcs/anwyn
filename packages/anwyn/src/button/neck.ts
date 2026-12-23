// The outline of a pill and the drop that leaves it, joined by a neck until it snaps. Pure: arcs and lines only.

const n = (value: number): string => value.toFixed(2);

/**
 * An svg path for a box of `width` by `height` px. `apart` is how far the pill's round end has drawn back from the
 * drop, which stays at the right; `snap` is how far it can before the neck breaks.
 */
export function outline(width: number, height: number, apart: number, snap: number): string {
  const r = height / 2;
  const end = width - r - apart; // the middle of the pill's round end
  const drop = width - r;
  const arc = `A${n(r)} ${n(r)} 0`;
  const start = `M${n(r)} 0H${n(end)}`;
  const back = `H${n(r)}${arc} 0 1 ${n(r)} 0Z`;
  // Still one: or a little further than one, when it has just come back.
  if (apart < 0.5) return `${start}${arc} 0 1 ${n(end)} ${n(height)}${back}`;
  if (apart >= snap)
    return (
      `${start}${arc} 0 1 ${n(end)} ${n(height)}${back}` +
      `M${n(drop)} 0${arc} 0 1 ${n(drop)} ${n(height)}${arc} 0 1 ${n(drop)} 0Z`
    );

  // Two circles touch both round ends, one above and one below, and what's left between them is the neck.
  const half = apart / 2;
  const waist = r * Math.sqrt(1 - (apart / snap) ** 2);
  const q = (half * half + waist * waist - r * r) / (2 * (r - waist));
  const reach = r / (r + q);
  const x = half * reach;
  const y = (waist + q) * reach;
  const curve = `A${n(q)} ${n(q)} 0 0 0`;
  return (
    `${start}${arc} 0 1 ${n(end + x)} ${n(r - y)}` +
    `${curve} ${n(drop - x)} ${n(r - y)}` +
    `${arc} 1 1 ${n(drop - x)} ${n(r + y)}` +
    `${curve} ${n(end + x)} ${n(r + y)}` +
    `${arc} 0 1 ${n(end)} ${n(height)}${back}`
  );
}
