/** The world painted without WebGL, a pixel at a time: on the server, and in a browser that has no other way. */
import type { GroundMap } from "./photo";
import type { Axes, Vec } from "./sphere";

/** What's left of sunlight that has come through the air, for a sun this high (1 is overhead). As in the shader. */
export const through = (depth: number, mu: number): number =>
  Math.exp(-depth * (1 / (Math.max(mu, 0) + 0.055) - 1 / 1.055));

// For red, green and blue: the air the light comes through, the blue of the sky, the air before you, and the lamps.
const DEPTH = [0.045, 0.115, 0.25];
const SKY = [0.03, 0.04, 0.06];
const THICK = [0.012, 0.025, 0.05];
const LAMP = [1, 0.72, 0.42];
const LINEAR = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2);
const smooth = (from: number, to: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
/** From light to a byte, as film would take it: worked out once, in steps that are finest in the dark. */
const STEPS = 4096;
const FILM = Float32Array.from({ length: STEPS + 1 }, (_, i) => {
  const c = (1 - Math.exp(-((i / STEPS) ** 2) * 10)) ** (1 / 2.2);
  return 255 * (c * 0.6 + c * c * (3 - 2 * c) * 0.4);
});
const film = (light: number): number => FILM[Math.min(STEPS, Math.round(Math.sqrt(light / 4) * STEPS))];

/**
 * Paints a square of `size` pixels, four bytes each, with the world `radius` pixels in its middle. Around it, pixels take
 * the colour of the edge nearest to them, for whoever cuts the circle out: as many of them as `around`, or all.
 */
export function paintPlain(
  out: Uint8Array | Uint8ClampedArray,
  size: number,
  radius: number,
  [right, up, front]: Axes,
  sun: Vec | null,
  { width, height, data }: GroundMap,
  around = size,
): void {
  const s = sun ?? evenSun([right, up, front]);
  // Nothing is made in here for each pixel: that alone took most of the time.
  const corner = [0, 0, 0, 0];
  const share = [0, 0, 0, 0];
  const at = (c: number, table: Float32Array): number =>
    table[data[corner[0] + c]] * share[0] +
    table[data[corner[1] + c]] * share[1] +
    table[data[corner[2] + c]] * share[2] +
    table[data[corner[3] + c]] * share[3];
  for (let i = 0; i < size * size; i++) {
    let x = ((i % size) + 0.5 - size / 2) / radius;
    let y = (size / 2 - Math.floor(i / size) - 0.5) / radius;
    const far = Math.sqrt(x * x + y * y);
    if (far > 1 + around / radius) continue;
    if (far > 0.998) {
      x = (x / far) * 0.998;
      y = (y / far) * 0.998;
    }
    const z = Math.sqrt(1 - x * x - y * y);
    const ex = right[0] * x + up[0] * y + front[0] * z;
    const ey = right[1] * x + up[1] * y + front[1] * z;
    const ez = right[2] * x + up[2] * y + front[2] * z;
    const high = ex * s[0] + ey * s[1] + ez * s[2];
    const mu = sun ? high : Math.max(0.1, high * 0.6 + 0.4);

    const u = (Math.atan2(ex, ez) / (2 * Math.PI) + 0.5) * width - 0.5;
    const v = Math.min(height - 1, Math.max(0, (Math.acos(Math.min(1, Math.max(-1, ey))) / Math.PI) * height - 0.5));
    const left = Math.floor(u);
    const top = Math.floor(v);
    const a = u - left;
    const b = v - top;
    const x0 = (left + width) % width;
    const x1 = (left + 1) % width;
    const row0 = top * width;
    const row1 = Math.min(height - 1, top + 1) * width;
    corner[0] = (row0 + x0) * 4;
    corner[1] = (row0 + x1) * 4;
    corner[2] = (row1 + x0) * 4;
    corner[3] = (row1 + x1) * 4;
    share[0] = (1 - a) * (1 - b);
    share[1] = a * (1 - b);
    share[2] = (1 - a) * b;
    share[3] = a * b;

    const r = at(0, LINEAR);
    const g = at(1, LINEAR);
    const bl = at(2, LINEAR);
    const grey = r * 0.3 + g * 0.59 + bl * 0.11;
    const tone = 0.66 + 0.34 * smooth(0.35, 0.75, grey);
    const day = Math.max(0, mu) * smooth(-0.02, 0.06, mu);
    const sky = smooth(-0.12, 0.3, mu);
    const veil = smooth(-0.06, 0.4, mu) * 0.75;
    const path = 1 / (z + 0.1);
    const lamp = sun ? at(3, LINEAR) * (1 - smooth(-0.12, 0.02, mu)) * 1.3 : 0;
    for (let c = 0; c < 3; c++) {
      const ground = (grey + ((c === 0 ? r : c === 1 ? g : bl) - grey) * 0.86) * tone;
      const air = through(DEPTH[c] * 0.5, mu);
      const lit = ground * (day * air * air + sky * SKY[c] + 0.0018);
      const clear = Math.exp(-THICK[c] * path);
      out[i * 4 + c] = film(lit * clear + (1 - clear) * veil * air + lamp * LAMP[c]);
    }
    out[i * 4 + 3] = 255;
  }
}

/** Where the light comes from when it's even: over your left shoulder. */
export const evenSun = ([right, up, out]: Axes): Vec => {
  const at = (i: 0 | 1 | 2): number => -0.42 * right[i] + 0.45 * up[i] + 0.79 * out[i];
  return [at(0), at(1), at(2)];
};

/** Pixels as the address of a picture: a BMP, which every browser reads and which needs no packing. */
export function toPicture(pixels: Uint8Array, size: number): string {
  const row = Math.ceil((size * 3) / 4) * 4;
  const bytes = new Uint8Array(54 + row * size);
  const head = new DataView(bytes.buffer);
  head.setUint16(0, 0x424d);
  head.setUint32(2, bytes.length, true);
  head.setUint32(10, 54, true);
  head.setUint32(14, 40, true);
  head.setInt32(18, size, true);
  // Below 0: the rows run from the top.
  head.setInt32(22, -size, true);
  head.setUint16(26, 1, true);
  head.setUint16(28, 24, true);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++)
      for (let c = 0; c < 3; c++) bytes[54 + y * row + x * 3 + c] = pixels[(y * size + x) * 4 + 2 - c];
  return `data:image/bmp;base64,${btoa(String.fromCharCode(...bytes))}`;
}
