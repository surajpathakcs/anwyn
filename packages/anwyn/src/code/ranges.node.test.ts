import assert from "node:assert/strict";
import { it } from "node:test";
import { parseFocus } from "./ranges";

const lines = (focus: string): number[] => {
  const test = parseFocus(focus);
  return Array.from({ length: 12 }, (_, i) => i + 1).filter((n) => test?.(n));
};

it("parseFocus reads lines and ranges, spaced or reversed", () => {
  assert.deepEqual(lines("2, 5-8"), [2, 5, 6, 7, 8]);
  assert.deepEqual(lines(" 8 - 5 ,1 0"), [5, 6, 7, 8, 10]);
  assert.deepEqual(lines("0-2"), [1, 2]);
});

it("parseFocus gives null for nothing usable and drops nonsense", () => {
  for (const focus of [undefined, "", " , ", "a-b", "0", "-3", "1-2-3", "2.5"]) {
    assert.equal(parseFocus(focus), null, String(focus));
  }
  assert.deepEqual(lines("x, 3, ?"), [3]);
});

it("parseFocus keeps only the ends of a huge range", () => {
  assert.equal(parseFocus("1-999999999999")?.(123456789), true);
});
