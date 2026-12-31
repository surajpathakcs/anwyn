import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { facing, halves } from "./halves";

const solo = { x: 0, y: 0, width: 180, height: 80 };
const team = { x: 190, y: 0, width: 180, height: 80 };
const under = { x: 0, y: 90, width: 180, height: 80 };

describe("the border that draws itself", () => {
  it("starts from the side that faces the other card", () => {
    assert.equal(facing(solo, team), "right");
    assert.equal(facing(team, solo), "left");
    assert.equal(facing(solo, under), "bottom");
    assert.equal(facing(under, solo), "top");
    assert.equal(facing({ ...team, y: 0 }, under), "left");
  });
  it("goes round both ways, to the middle of the side across", () => {
    assert.deepEqual(halves(solo, 10.75, "right"), [
      "M179.25 40L179.25 69.25A10 10 0 0 1 169.25 79.25L10.75 79.25A10 10 0 0 1 0.75 69.25L0.75 39",
      "M179.25 40L179.25 10.75A10 10 0 0 0 169.25 0.75L10.75 0.75A10 10 0 0 0 0.75 10.75L0.75 41",
    ]);
    for (const [side, start, end] of [
      ["left", "M0.75 40L", /L179.25 (39|41)$/],
      ["top", "M90 0.75L", /L(89|91) 79.25$/],
      ["bottom", "M90 79.25L", /L(89|91) 0.75$/],
    ] as const)
      for (const half of halves(solo, 14, side)) assert.ok(half.startsWith(start) && end.test(half), half);
  });
});
