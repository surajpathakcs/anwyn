import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { columns, rows, type Packed } from "./pack";

const flat = ({ boxes }: Packed): number[][] => boxes.map((b) => [b.left, b.top, b.width, b.height]);

describe("rows", () => {
  it("justifies full rows to the wall and leaves the last one be", () => {
    const packed = rows([1.5, 1.5, 1.5, 1.5, 1], 620, { size: 200, gap: 20 });
    assert.deepEqual(flat(packed), [
      [0, 0, 300, 200],
      [320, 0, 300, 200],
      [0, 220, 300, 200],
      [320, 220, 300, 200],
      [0, 440, 250, 250],
    ]);
    assert.equal(packed.height, 690);
  });

  it("never drifts by rounding", () => {
    const { boxes } = rows([1, 1, 1], 1000, { size: 330, gap: 7 });
    assert.deepEqual(
      boxes.map((b) => [b.left, b.width]),
      [
        [0, 329],
        [336, 328],
        [671, 329],
      ],
    );
  });

  it("holds one photo to 1.25 of the size", () => {
    assert.deepEqual(flat(rows([1], 900, { size: 200, gap: 12 })), [[0, 0, 250, 250]]);
    assert.deepEqual(flat(rows([1.5], 320, { size: 260, gap: 12 })), [[0, 0, 320, 213]]);
  });

  it("takes very wide, very tall and narrow walls", () => {
    assert.deepEqual(flat(rows([10], 500, { size: 200, gap: 10 })), [[0, 0, 500, 50]]);
    assert.deepEqual(flat(rows([0.1], 500, { size: 200, gap: 10 })), [[0, 0, 25, 250]]);
    const narrow = rows([0.7, 0.7, 1.5, 8, 0.1], 100, { size: 260, gap: 12 });
    for (const box of narrow.boxes) {
      assert.ok(box.width >= 0 && box.left >= 0 && box.left + box.width <= 100, JSON.stringify(box));
    }
  });

  it("leaves room below, and nothing for nothing", () => {
    assert.deepEqual(flat(rows([1, 1], 410, { size: 200, gap: 10, below: 30 })), [
      [0, 0, 200, 230],
      [210, 0, 200, 230],
    ]);
    assert.deepEqual(rows([], 500, { size: 200, gap: 10 }), { boxes: [], height: 0 });
  });
});

describe("columns", () => {
  it("sends each to the shortest column, the first of equals", () => {
    const packed = columns([1, 0.5, 2, 1], 410, { size: 200, gap: 10 });
    assert.deepEqual(flat(packed), [
      [0, 0, 200, 200],
      [210, 0, 200, 400],
      [0, 210, 200, 100],
      [0, 320, 200, 200],
    ]);
    assert.equal(packed.height, 520);
  });

  it("is one column when there's only room for one", () => {
    assert.deepEqual(flat(columns([2], 320, { size: 260, gap: 12 })), [[0, 0, 320, 160]]);
    assert.deepEqual(flat(columns([1], 90, { size: 260, gap: 12 })), [[0, 0, 90, 90]]);
    assert.deepEqual(columns([], 500, { size: 200, gap: 10 }), { boxes: [], height: 0 });
  });
});
