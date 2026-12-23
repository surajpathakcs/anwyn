import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { apart, fraction, give, move, nearest, pull, snap } from "./steps";

const tenths = { min: 0, max: 1, step: 0.1 };

describe("slider steps", () => {
  it("lands on steps without float dust, inside the ends", () => {
    assert.equal(snap(0.31, tenths), 0.3);
    assert.equal(snap(7, tenths), 1);
    assert.equal(snap(-7, tenths), 0);
    assert.equal(snap(10, { min: 0, max: 10, step: 3 }), 9);
    assert.equal(snap(3e-7, { min: 0, max: 1, step: 1e-7 }), 3e-7);
    assert.equal(fraction(15, { min: 10, max: 20, step: 1 }), 0.5);
  });

  it("calls the nearest thumb, and keeps the gap", () => {
    assert.equal(nearest([2, 8], 4), 0);
    assert.equal(nearest([2, 8], 6), 1);
    assert.equal(nearest([5, 5], 6), 1);
    assert.equal(nearest([5, 5], 4), 0);
    const scale = { min: 0, max: 10, step: 1 };
    assert.deepEqual(move([2, 8], 0, 9, scale, 2), [6, 8]);
    assert.deepEqual(move([2, 8], 1, 0, scale, 2), [2, 4]);
  });

  it("pulls to a mark, gives a little, and parts two labels", () => {
    assert.equal(pull(4.8, [5], 0.3), 5);
    assert.equal(pull(4, [5], 0.3), 4);
    assert.equal(give(0, 12), 0);
    assert.ok(give(1000, 12) < 12 && give(-1000, 12) > -12);
    assert.equal(apart(100, 40, 40, 4), 0);
    assert.equal(apart(0, 40, 40, 4), 22);
  });
});
