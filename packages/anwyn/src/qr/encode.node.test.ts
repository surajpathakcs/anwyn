import assert from "node:assert/strict";
import { it } from "node:test";
import { dataCodewords, dataFor, encode, interleave, modeOf, rawModules, reedSolomon } from "./encode";
import { alignmentAt, formatBits, matrixOf, versionBits } from "./matrix";
import { BLOCKS, ECC } from "./tables";
import type { QRLevel } from "./types";

const levels: QRLevel[] = ["L", "M", "Q", "H"];

it("encodes the standard's own example, 01234567 at 1-M", () => {
  const data = dataFor("01234567", 1, "M") ?? [];
  assert.deepEqual(data, [16, 32, 12, 86, 97, 128, 236, 17, 236, 17, 236, 17, 236, 17, 236, 17]);
  assert.deepEqual(reedSolomon(data, 10), [0xa5, 0x24, 0xd4, 0xc1, 0xed, 0x36, 0xc7, 0x87, 0x2c, 0x55]);
});

it("encodes the well-known HELLO WORLD at 1-M and 1-Q", () => {
  const data = dataFor("HELLO WORLD", 1, "M") ?? [];
  assert.deepEqual(data, [32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17]);
  assert.deepEqual(reedSolomon(data, 10), [196, 35, 39, 119, 235, 215, 231, 226, 93, 23]);
  assert.deepEqual(dataFor("HELLO WORLD", 1, "Q"), [32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236]);
});

it("holds exactly what the standard's capacity table says", () => {
  // Numeric, alphanumeric and byte, at L, M, Q and H.
  const table: Record<number, number[][]> = {
    1: [
      [41, 25, 17],
      [34, 20, 14],
      [27, 16, 11],
      [17, 10, 7],
    ],
    10: [
      [652, 395, 271],
      [513, 311, 213],
      [364, 221, 151],
      [288, 174, 119],
    ],
    40: [
      [7089, 4296, 2953],
      [5596, 3391, 2331],
      [3993, 2420, 1663],
      [3057, 1852, 1273],
    ],
  };
  for (const [version, rows] of Object.entries(table)) {
    rows.forEach((row, l) => {
      ["7", "A", "a"].forEach((char, m) => {
        const fits = (n: number) => dataFor(char.repeat(n), Number(version), levels[l]) !== null;
        assert.ok(fits(row[m]) && !fits(row[m] + 1), `${version}-${levels[l]} ${char} ${row[m]}`);
      });
    });
  }
  assert.equal(encode("a".repeat(2954), "L"), null);
  assert.equal(encode("7".repeat(100_000), "L"), null);
});

it("has tables that add up at every version and level", () => {
  for (let v = 1; v <= 40; v++) {
    levels.forEach((level, l) => {
      const data = dataCodewords(v, level);
      assert.ok(data > 0 && data >= BLOCKS[level][v - 1]);
      if (l) assert.ok(data < dataCodewords(v, levels[l - 1]), `${v}-${level}`);
      if (v > 1) assert.ok(data > dataCodewords(v - 1, level), `${v}-${level}`);
      assert.ok(ECC[level][v - 1] <= 30);
      const all = interleave(new Array<number>(data).fill(1), v, level);
      assert.equal(all.length, Math.floor(rawModules(v) / 8));
    });
  }
});

it("writes format and version as the standard's tables do", () => {
  assert.equal(formatBits("M", 0), 0b101010000010010);
  assert.equal(formatBits("L", 0), 0b111011111000100);
  assert.equal(formatBits("Q", 0), 0b011010101011111);
  assert.equal(formatBits("H", 0), 0b001011010001001);
  assert.equal(versionBits(7), 0b000111110010010100);
  assert.equal(versionBits(40), 0b101000110001101001);
  assert.deepEqual(alignmentAt(7), [6, 22, 38]);
  assert.deepEqual(alignmentAt(32), [6, 34, 60, 86, 112, 138]);
  assert.deepEqual(alignmentAt(40), [6, 30, 58, 86, 114, 142, 170]);
});

it("picks the tightest mode, and counts bytes in UTF-8", () => {
  assert.deepEqual(["", "42", "AB 1:/", "ab", "é"].map(modeOf), ["numeric", "numeric", "alphanumeric", "byte", "byte"]);
  assert.ok(dataFor("é".repeat(8), 1, "L"));
  assert.equal(dataFor("é".repeat(9), 1, "L"), null);
});

it("draws a matrix of the right size with its finders", () => {
  const encoded = encode("https://example.com", "M");
  assert.ok(encoded);
  const { size, modules } = matrixOf(encoded);
  assert.equal(size, encoded.version * 4 + 17);
  assert.equal(modules.slice(0, 8).join(""), "11111110");
});
