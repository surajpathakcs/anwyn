// Vectors, the row-major 3 × 3 matrices that turn the rose, and the light it stands in.

export type V3 = [number, number, number];
export const norm = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
export const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

// Lit from the upper left, in front.
export const LIGHT: Readonly<V3> = norm([-0.45, 0.6, 0.66]);
export const GLINT: Readonly<V3> = norm([LIGHT[0], LIGHT[1], LIGHT[2] + 1]);

export type M3 = number[];
export const mul = (a: M3, b: M3): M3 =>
  [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => {
    const r = k - (k % 3);
    const c = k % 3;
    return a[r] * b[c] + a[r + 1] * b[3 + c] + a[r + 2] * b[6 + c];
  });
export const rotX = (a: number) => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)];
export const rotY = (a: number) => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)];
export const rotZ = (a: number) => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1];
/** Rows: screen right, screen up, toward the viewer. */
export const camera = (yaw: number, pitch: number) =>
  mul([1, 0, 0, 0, Math.sin(pitch), Math.cos(pitch), 0, -Math.cos(pitch), Math.sin(pitch)], rotZ(yaw));
