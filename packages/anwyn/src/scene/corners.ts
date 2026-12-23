import type { ScenePoint } from "./types";

type Corners = readonly [ScenePoint, ScenePoint, ScenePoint, ScenePoint];

/** True when the corners go round clockwise without crossing or lying on a line. */
export function isScreen(corners: Corners): boolean {
  return corners.every((a, i) => {
    const b = corners[(i + 1) % 4];
    const c = corners[(i + 2) % 4];
    const turn = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    return turn > 1; // so NaN says no too
  });
}

/**
 * The one CSS transform that lays a flat box of width × height on four corners, seen in perspective. It turns about
 * the box's top left. Null for corners no screen can have.
 */
export function layOn(corners: Corners, width: number, height: number): string | null {
  if (!isScreen(corners) || !(width > 0) || !(height > 0)) return null;
  const [a, b, c, d] = corners;
  const x1 = b[0] - c[0];
  const y1 = b[1] - c[1];
  const x2 = d[0] - c[0];
  const y2 = d[1] - c[1];
  const sx = a[0] - b[0] + c[0] - d[0];
  const sy = a[1] - b[1] + c[1] - d[1];
  const det = x1 * y2 - x2 * y1;
  const g = (sx * y2 - x2 * sy) / det;
  const h = (x1 * sy - sx * y1) / det;
  const across = [(b[0] - a[0] + g * b[0]) / width, (b[1] - a[1] + g * b[1]) / width, 0, g / width];
  const down = [(d[0] - a[0] + h * d[0]) / height, (d[1] - a[1] + h * d[1]) / height, 0, h / height];
  return `matrix3d(${[...across, ...down, 0, 0, 1, 0, a[0], a[1], 0, 1].join(", ")})`;
}
