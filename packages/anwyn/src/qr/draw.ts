// Modules to one SVG path, to be filled even-odd. Pure.
import type { Matrix } from "./matrix";

/** Light margin on every side, in modules: the standard's quiet zone. */
export const QUIET = 4;

/** A rectangle with corners of radius `r`. */
function box(x: number, y: number, w: number, r: number): string {
  if (!r) return `M${x} ${y}h${w}v${w}h${-w}z`;
  const side = +(w - 2 * r).toFixed(2);
  const turn = (dx: number, dy: number): string => `a${r} ${r} 0 0 1 ${dx} ${dy}`;
  return `M${x + r} ${y}h${side}${turn(r, r)}v${side}${turn(-r, r)}h${-side}${turn(-r, -r)}v${-side}${turn(r, -r)}z`;
}

const finder = (x: number, y: number, round: boolean): string =>
  box(x, y, 7, round ? 1.4 : 0) + box(x + 1, y + 1, 5, round ? 0.8 : 0) + box(x + 2, y + 2, 3, round ? 0.8 : 0);

/** The side of the square cleared for a picture: odd, so it sits on the grid, and under a quarter of the code's. */
export const holeFor = (size: number): number => 2 * Math.round((size * 0.24 - 1) / 2) + 1;

export function pathOf({ size, modules }: Matrix, shape: "square" | "round", hole = 0): string {
  const round = shape === "round";
  const from = (size - hole) / 2;
  const inHole = (x: number, y: number): boolean => x >= from && x < from + hole && y >= from && y < from + hole;
  const inFinder = (x: number, y: number): boolean => (x < 7 && (y < 7 || y >= size - 7)) || (y < 7 && x >= size - 7);
  const dark = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < size && y < size && modules[y * size + x] === 1 && !inHole(x, y) && !inFinder(x, y);

  let d = finder(QUIET, QUIET, round) + finder(QUIET + size - 7, QUIET, round) + finder(QUIET, QUIET + size - 7, round);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const px = x + QUIET;
      const py = y + QUIET;
      if (!round) {
        if (!dark(x, y)) continue;
        let run = 1;
        while (dark(x + run, y)) run++;
        d += `M${px} ${py}h${run}v1h${-run}z`;
        x += run - 1;
        continue;
      }
      const up = dark(x, y - 1);
      const down = dark(x, y + 1);
      const left = dark(x - 1, y);
      const right = dark(x + 1, y);
      if (dark(x, y)) {
        // A corner is rounded where nothing carries on from it.
        const tl = !up && !left;
        const tr = !up && !right;
        const br = !down && !right;
        const bl = !down && !left;
        d +=
          (tl ? `M${px} ${py + 0.5}a.5.5 0 0 1 .5-.5` : `M${px} ${py}h.5`) +
          (tr ? `h0a.5.5 0 0 1 .5.5` : `h.5v.5`) +
          (br ? `a.5.5 0 0 1-.5.5` : `v.5h-.5`) +
          (bl ? `a.5.5 0 0 1-.5-.5z` : `h-.5z`);
        continue;
      }
      if (inHole(x, y) || inFinder(x, y)) continue;
      // And the inside of an elbow is filled out, so the shapes flow.
      if (up && left && dark(x - 1, y - 1)) d += `M${px} ${py}h.5a.5.5 0 0 0-.5.5z`;
      if (up && right && dark(x + 1, y - 1)) d += `M${px + 1} ${py}v.5a.5.5 0 0 0-.5-.5z`;
      if (down && right && dark(x + 1, y + 1)) d += `M${px + 1} ${py + 1}h-.5a.5.5 0 0 0 .5-.5z`;
      if (down && left && dark(x - 1, y + 1)) d += `M${px} ${py + 1}v-.5a.5.5 0 0 0 .5.5z`;
    }
  }
  return d;
}
