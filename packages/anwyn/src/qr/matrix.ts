// Codewords to modules: the fixed patterns, the data woven between them, and the mask that reads best. Pure.
import type { Encoded } from "./encode";

export interface Matrix {
  size: number;
  /** 1 is dark. Row by row. */
  modules: Uint8Array;
  mask: number;
}

const MASKS: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

export function alignmentAt(version: number): number[] {
  if (version === 1) return [];
  const count = Math.floor(version / 7) + 2;
  const step = version === 32 ? 26 : Math.ceil((version * 4 + 4) / (count * 2 - 2)) * 2;
  const out = [6];
  for (let at = version * 4 + 10; out.length < count; at -= step) out.splice(1, 0, at);
  return out;
}

/** The 15 bits that say the level and the mask. */
export function formatBits(level: Encoded["level"], mask: number): number {
  const data = ({ L: 1, M: 0, Q: 3, H: 2 }[level] << 3) | mask;
  let rest = data;
  for (let i = 0; i < 10; i++) rest = (rest << 1) ^ ((rest >>> 9) * 0x537);
  return ((data << 10) | rest) ^ 0x5412;
}

/** The 18 bits that say the version, from 7 up. */
export function versionBits(version: number): number {
  let rest = version;
  for (let i = 0; i < 12; i++) rest = (rest << 1) ^ ((rest >>> 11) * 0x1f25);
  return (version << 12) | rest;
}

/** How hard a pattern is to read, by the standard's four rules. */
function penalty(modules: Uint8Array, size: number): number {
  let score = 0;
  let dark = 0;
  for (let across = 0; across < 2; across++) {
    for (let a = 0; a < size; a++) {
      let line = "";
      for (let b = 0; b < size; b++) line += String(modules[across ? b * size + a : a * size + b]);
      for (const run of line.match(/0{5,}|1{5,}/g) ?? []) score += run.length - 2;
      // A false finder: 1011101 with four light beside it, the margin counting as light.
      const wide = `0000${line}0000`;
      for (let at = wide.indexOf("1011101"); at >= 0; at = wide.indexOf("1011101", at + 1)) {
        if (wide.slice(at - 4, at) === "0000") score += 40;
        if (wide.slice(at + 7, at + 11) === "0000") score += 40;
      }
    }
  }
  for (let i = 0; i < modules.length; i++) {
    dark += modules[i];
    if (i % size === size - 1 || i + size >= modules.length) continue;
    const m = modules[i];
    if (modules[i + 1] === m && modules[i + size] === m && modules[i + size + 1] === m) score += 3;
  }
  return score + 10 * (Math.ceil(Math.abs(dark * 20 - modules.length * 10) / modules.length) - 1);
}

export function matrixOf({ version, level, codewords }: Encoded): Matrix {
  const size = version * 4 + 17;
  const modules = new Uint8Array(size * size);
  const fixed = new Uint8Array(size * size);
  const set = (x: number, y: number, dark: number | boolean): void => {
    modules[y * size + x] = dark ? 1 : 0;
    fixed[y * size + x] = 1;
  };
  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  /** Square rings about (cx, cy), dark where `dark` says for their distance from it. */
  const rings = (cx: number, cy: number, reach: number, dark: (d: number) => boolean): void => {
    for (let dy = -reach; dy <= reach; dy++) {
      for (let dx = -reach; dx <= reach; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, dark(Math.max(Math.abs(dx), Math.abs(dy))));
      }
    }
  };
  for (const [x, y] of [
    [3, 3],
    [size - 4, 3],
    [3, size - 4],
  ])
    rings(x, y, 4, (d) => d !== 2 && d !== 4);
  const marks = alignmentAt(version);
  const last = marks.length - 1;
  marks.forEach((x, i) =>
    marks.forEach((y, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return;
      rings(x, y, 2, (d) => d !== 1);
    }),
  );
  const format = (mask: number): void => {
    const bits = formatBits(level, mask);
    const bit = (i: number): number => (bits >>> i) & 1;
    for (let i = 0; i < 6; i++) set(8, i, bit(i));
    set(8, 7, bit(6));
    set(8, 8, bit(7));
    set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, 1);
  };
  format(0);
  if (version >= 7) {
    const bits = versionBits(version);
    for (let i = 0; i < 18; i++) {
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      set(a, b, (bits >>> i) & 1);
      set(b, a, (bits >>> i) & 1);
    }
  }
  // Two columns at a time from the right, up then down, stepping over the timing column.
  let at = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      const y = (right + 1) & 2 ? step : size - 1 - step;
      for (const x of [right, right - 1]) {
        if (fixed[y * size + x] || at >= codewords.length * 8) continue;
        modules[y * size + x] = (codewords[at >>> 3] >>> (7 - (at & 7))) & 1;
        at++;
      }
    }
  }
  const flip = (mask: number): void => {
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) if (!fixed[y * size + x] && MASKS[mask](x, y)) modules[y * size + x] ^= 1;
  };
  let best = 0;
  let least = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    flip(mask);
    format(mask);
    const score = penalty(modules, size);
    if (score < least) [best, least] = [mask, score];
    flip(mask);
  }
  flip(best);
  format(best);
  return { size, modules, mask: best };
}
