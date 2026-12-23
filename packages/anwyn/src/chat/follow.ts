/** How near the end still counts as at the end, in pixels. */
const NEAR = 24;

/** Whether to keep following the end after a scroll. Moving up lets go at once. */
export function follows(was: boolean, top: number, lastTop: number, distance: number): boolean {
  if (distance <= 1) return true;
  if (top < lastTop) return false;
  return distance < NEAR ? true : was;
}
