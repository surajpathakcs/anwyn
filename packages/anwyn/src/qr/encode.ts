// Text to codewords: one mode for the whole value, the smallest version that holds it, Reed-Solomon, interleaved. Pure.
import { BLOCKS, ECC } from "./tables";
import type { QRLevel } from "./types";

const ALNUM = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";

export type Mode = "numeric" | "alphanumeric" | "byte";

export const modeOf = (value: string): Mode =>
  /^\d*$/.test(value) ? "numeric" : /^[0-9A-Z $%*+\-./:]*$/.test(value) ? "alphanumeric" : "byte";

/** Modules left for codewords once the patterns every code has are taken. */
export function rawModules(version: number): number {
  let n = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const marks = Math.floor(version / 7) + 2;
    n -= (25 * marks - 10) * marks - 55;
    if (version >= 7) n -= 36;
  }
  return n;
}

export const dataCodewords = (version: number, level: QRLevel): number =>
  Math.floor(rawModules(version) / 8) - ECC[level][version - 1] * BLOCKS[level][version - 1];

/** The value's bits after the mode and the count, and what the count counts. */
function payload(value: string, mode: Mode): { bits: string; count: number } {
  const bin = (n: number, width: number): string => n.toString(2).padStart(width, "0");
  let bits = "";
  if (mode === "numeric") {
    for (let i = 0; i < value.length; i += 3) {
      const group = value.slice(i, i + 3);
      bits += bin(Number(group), group.length * 3 + 1);
    }
    return { bits, count: value.length };
  }
  if (mode === "alphanumeric") {
    for (let i = 0; i < value.length; i += 2) {
      const a = ALNUM.indexOf(value[i]);
      bits += i + 1 < value.length ? bin(a * 45 + ALNUM.indexOf(value[i + 1]), 11) : bin(a, 6);
    }
    return { bits, count: value.length };
  }
  const bytes = new TextEncoder().encode(value);
  for (const byte of bytes) bits += bin(byte, 8);
  return { bits, count: bytes.length };
}

const countWidth = (mode: Mode, version: number): number => {
  const size = version <= 9 ? 0 : version <= 26 ? 1 : 2;
  return { numeric: [10, 12, 14], alphanumeric: [9, 11, 13], byte: [8, 16, 16] }[mode][size];
};

/** Product in GF(256) with the polynomial QR uses. */
function times(a: number, b: number): number {
  let out = 0;
  for (let i = 7; i >= 0; i--) {
    out = (out << 1) ^ ((out >>> 7) * 0x11d);
    out ^= ((b >>> i) & 1) * a;
  }
  return out;
}

/** The `length` error correction codewords of a block. */
export function reedSolomon(data: ArrayLike<number>, length: number): number[] {
  // The generator, without its leading 1, highest power first.
  const generator = new Array<number>(length).fill(0);
  generator[length - 1] = 1;
  for (let i = 0, root = 1; i < length; i++, root = times(root, 2)) {
    for (let j = 0; j < length; j++) generator[j] = times(generator[j], root) ^ (generator[j + 1] ?? 0);
  }
  const rest = new Array<number>(length).fill(0);
  for (const byte of Array.from(data)) {
    const factor = byte ^ (rest.shift() ?? 0);
    rest.push(0);
    generator.forEach((g, j) => (rest[j] ^= times(g, factor)));
  }
  return rest;
}

/** The data codewords: mode, count, value, end, and padding up to the version's room. */
export function dataFor(value: string, version: number, level: QRLevel): number[] | null {
  const mode = modeOf(value);
  const { bits, count } = payload(value, mode);
  const width = countWidth(mode, version);
  const room = dataCodewords(version, level) * 8;
  if (count >= 2 ** width || 4 + width + bits.length > room) return null;
  let all =
    { numeric: "0001", alphanumeric: "0010", byte: "0100" }[mode] + count.toString(2).padStart(width, "0") + bits;
  all += "0".repeat(Math.min(4, room - all.length));
  all += "0".repeat((8 - (all.length % 8)) % 8);
  const out: number[] = [];
  for (let i = 0; i < all.length; i += 8) out.push(parseInt(all.slice(i, i + 8), 2));
  for (let pad = 0; out.length < room / 8; pad++) out.push(pad % 2 ? 0x11 : 0xec);
  return out;
}

/** Splits into blocks, gives each its correction, and deals them out a codeword at a time. */
export function interleave(data: number[], version: number, level: QRLevel): number[] {
  const count = BLOCKS[level][version - 1];
  const ecc = ECC[level][version - 1];
  const total = Math.floor(rawModules(version) / 8);
  const short = Math.floor(data.length / count);
  const longFrom = count - (total % count);
  let at = 0;
  const blocks = Array.from({ length: count }, (_, i) => {
    const block = data.slice(at, (at += short + (i < longFrom ? 0 : 1)));
    return { block, check: reedSolomon(block, ecc) };
  });
  const out: number[] = [];
  for (let i = 0; i <= short; i++) for (const { block } of blocks) if (i < block.length) out.push(block[i]);
  for (let i = 0; i < ecc; i++) for (const { check } of blocks) out.push(check[i]);
  return out;
}

export interface Encoded {
  version: number;
  level: QRLevel;
  codewords: number[];
}

/** The smallest version that holds `value` at `level`, or null when not even 40 does. */
export function encode(value: string, level: QRLevel): Encoded | null {
  // Nothing longer fits, so nothing longer is worth turning into bits.
  if (value.length > 7089) return null;
  for (let version = 1; version <= 40; version++) {
    const data = dataFor(value, version, level);
    if (data) return { version, level, codewords: interleave(data, version, level) };
  }
  return null;
}
