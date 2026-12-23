// The outline of a picture that bends like a sheet of paper. Pure: no DOM.

/** Points along each edge. The same number every time, so one outline can become another. */
const POINTS = 16;

const percent = (share: number): string => `${Math.round(share * 1e4) / 100}%`;

/**
 * A clip-path for a picture bent by a share of its height: above 0 its corners hang down, below 0 they curl up, and
 * at 0 it's flat. Both long edges bend the same way, which is what makes it look like a sheet and not a hole.
 */
export function bow(by: number): string {
  const depth = Math.abs(by);
  const top: string[] = [];
  const bottom: string[] = [];
  for (let i = 0; i <= POINTS; i++) {
    const x = i / POINTS;
    const corner = (2 * x - 1) ** 2; // 1 at the corners, 0 in the middle
    const middle = 1 - corner;
    top.push(`${percent(x)} ${percent(depth * (by > 0 ? corner : middle))}`);
    bottom.push(`${percent(x)} ${percent(1 - depth * (by > 0 ? middle : corner))}`);
  }
  return `polygon(${[...top, ...bottom.reverse()].join(", ")})`;
}
