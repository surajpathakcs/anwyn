// The arithmetic of folding a dialog into a button, and of letting a drawer go. Pure: no DOM.

export type Box = Pick<DOMRect, "left" | "top" | "width" | "height">;

/** How to move `home` over `button`, centre on centre, and how much to cut off each side so only that much shows. */
export function foldInto(button: Box, home: Box): { translate: string; inset: string } {
  const x = button.left + button.width / 2 - (home.left + home.width / 2);
  const y = button.top + button.height / 2 - (home.top + home.height / 2);
  const cutX = Math.max(0, (home.width - button.width) / 2);
  const cutY = Math.max(0, (home.height - button.height) / 2);
  return { translate: `${x}px ${y}px`, inset: `${cutY}px ${cutX}px` };
}

/**
 * Corners as they look. A pill is often given a radius of thousands of pixels, and on the way
 * down from there the dialog would be egg-shaped until the last moment.
 */
export const visibleRadius = (radius: string, { width, height }: Box): string =>
  radius.replace(/[\d.]+(?:e\+?\d+)?px/g, (px) => `${Math.min(parseFloat(px), width / 2, height / 2)}px`);

/** How far a drawer moves when pulled by `by` px. It follows the hand out, and resists being pulled further in. */
export const give = (by: number): number => (by >= 0 ? by : -14 * Math.log1p(-by / 14));

/** Whether a drawer of `size` px, let go `by` px out at `speed` px/s, carries on out. */
export const leaves = (by: number, speed: number, size: number): boolean => by > 0 && by + speed * 0.18 > size * 0.45;
