// The arithmetic of folding a dialog into a button, and of pulling a drawer. Pure: no DOM.

export type Box = Pick<DOMRect, "left" | "top" | "width" | "height">;

/** How to move `home` over `button`, centre on centre, and how many px to cut off each side so only that much shows. */
export function foldInto(button: Box, home: Box): { translate: string; cutX: number; cutY: number } {
  const x = button.left + button.width / 2 - (home.left + home.width / 2);
  const y = button.top + button.height / 2 - (home.top + home.height / 2);
  return {
    translate: `${x}px ${y}px`,
    cutX: Math.max(0, (home.width - button.width) / 2),
    cutY: Math.max(0, (home.height - button.height) / 2),
  };
}

/**
 * Corners as they look, in px. A pill is often given a radius of thousands of pixels, and on the way
 * down from there the dialog would be egg-shaped until the last moment.
 */
export function visibleRadius(radius: string, { width, height }: Box): number {
  const size = parseFloat(radius) || 0;
  return Math.min(/^[\d.]+%/.test(radius) ? (width * size) / 100 : size, width / 2, height / 2);
}

/** How far a drawer moves when pulled by `by` px. It follows the hand out, and resists being pulled further in. */
export const give = (by: number): number => (by >= 0 ? by : -14 * Math.log1p(-by / 14));
