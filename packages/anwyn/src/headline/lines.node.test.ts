import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { lineIndex, lineStarts, waits, type Box } from "./lines";

const box = (top: number, left = 0, height = 10): Box => ({ top, bottom: top + height, left, right: left + 20 });

describe("lines", () => {
  it("gathers words into lines by their tops", () => {
    assert.deepEqual(lineIndex([box(0), box(0), box(12), box(12), box(24)]), [0, 0, 1, 1, 2]);
    assert.deepEqual(lineIndex([]), []);
  });
  it("keeps a smaller and a larger word on their line", () => {
    assert.deepEqual(lineIndex([box(4, 0, 10), box(0, 30, 16), box(5, 60, 8)]), [0, 0, 0]);
  });
  it("tells lines apart when they overlap, at line height 0.9", () => {
    assert.deepEqual(lineIndex([box(0), box(9), box(18)]), [0, 1, 2]);
  });
  it("finds where each line starts, both ways", () => {
    const boxes = [box(0, 10), box(0, 40), box(12, 5)];
    assert.deepEqual(lineStarts(boxes, [0, 0, 1], false), [10, 5]);
    assert.deepEqual(lineStarts(boxes, [0, 0, 1], true), [60, 25]);
  });
  it("waits by line, by piece, and wipes the ink along a line", () => {
    assert.deepEqual(waits([0, 0, 1], "line", "rise", 1, 0.5), [1, 1, 1.5]);
    assert.deepEqual(waits([0, 0, 1], "word", "rise", 0, 0.5), [0, 0.5, 1]);
    assert.deepEqual(waits([0, 0, 1], "line", "ink", 0, 1), [0, 0.2, 1]);
  });
});
