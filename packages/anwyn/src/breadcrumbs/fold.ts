// How many crumbs go into "…". Pure.

/**
 * The number of crumbs to fold away, counted from the second. The first and the last always stay, and the ones nearest
 * the last stay longest: where you are, and what it's in. `more` is the width of "…", in the same unit as the rest.
 */
export function fold(widths: readonly number[], more: number, room: number): number {
  let need = widths.reduce((sum, width) => sum + width, 0);
  if (need <= room) return 0;
  const most = Math.max(0, widths.length - 2);
  need += more;
  let folded = 0;
  while (folded < most && need > room) need -= widths[++folded];
  return folded;
}
