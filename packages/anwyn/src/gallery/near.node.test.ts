import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { near } from "./near";

const box = (left: number, top: number, width: number, height: number) => ({ left, top, width, height });
// Two rows: two photos above three.
const boxes = [
  box(0, 0, 300, 200),
  box(310, 0, 290, 200),
  box(0, 210, 190, 200),
  box(200, 210, 190, 200),
  box(400, 210, 200, 200),
];

describe("near", () => {
  it("goes sideways along a row and stops at its ends", () => {
    assert.equal(near(boxes, 2, "ArrowRight"), 3);
    assert.equal(near(boxes, 4, "ArrowLeft"), 3);
    assert.equal(near(boxes, 1, "ArrowRight"), null);
    assert.equal(near(boxes, 2, "ArrowLeft"), null);
  });

  it("goes up and down to the one sharing most", () => {
    assert.equal(near(boxes, 0, "ArrowDown"), 2);
    assert.equal(near(boxes, 1, "ArrowDown"), 4);
    assert.equal(near(boxes, 3, "ArrowUp"), 0);
    assert.equal(near(boxes, 3, "ArrowDown"), null);
  });

  it("turns round from right to left, and knows the ends", () => {
    assert.equal(near(boxes, 2, "ArrowLeft", true), 3);
    assert.equal(near(boxes, 0, "End"), 4);
    assert.equal(near(boxes, 4, "Home"), 0);
    assert.equal(near(boxes, 0, "Enter"), null);
    assert.equal(near([], 0, "Home"), null);
  });
});
