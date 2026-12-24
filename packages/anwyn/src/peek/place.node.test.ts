import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { atRowEnd, besidePointer, keepInside, marginFor, type Point } from "./place";

const size = { width: 200, height: 260 };
const view = { width: 1000, height: 700 };
const margin = marginFor(size);
const whole = (at: Point): boolean =>
  at.x >= margin &&
  at.y >= margin &&
  at.x + size.width <= view.width - margin &&
  at.y + size.height <= view.height - margin;

describe("placing the picture", () => {
  it("sits beside the pointer, level with it", () => {
    assert.deepEqual(besidePointer({ x: 300, y: 350 }, size, view, 24, false), { x: 324, y: 220 });
    assert.deepEqual(besidePointer({ x: 500, y: 350 }, size, view, 24, true), { x: 276, y: 220 });
  });

  it("changes sides near an edge", () => {
    assert.equal(besidePointer({ x: 900, y: 350 }, size, view, 24, false).x, 676);
    assert.equal(besidePointer({ x: 100, y: 350 }, size, view, 24, true).x, 124);
  });

  it("is whole in the window wherever the pointer is", () => {
    for (const rtl of [false, true])
      for (let x = 0; x <= view.width; x += 50)
        for (let y = 0; y <= view.height; y += 50)
          assert.ok(whole(besidePointer({ x, y }, size, view, 24, rtl)), `${x},${y},${rtl}`);
  });

  it("lies over the end of a row", () => {
    const row = { left: 100, right: 800, top: 300, height: 80 };
    assert.deepEqual(atRowEnd(row, size, view, false), { x: 600, y: 210 });
    assert.deepEqual(atRowEnd(row, size, view, true), { x: 100, y: 210 });
    assert.ok(whole(atRowEnd({ ...row, top: -50 }, size, view, false)));
  });

  it("starts at the edge when the window is too small for it", () => {
    assert.deepEqual(keepInside({ x: 50, y: 50 }, size, { width: 100, height: 100 }), { x: margin, y: margin });
  });
});
