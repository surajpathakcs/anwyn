import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { bump, ease, grown, moveTo, nearest } from "./swell";

const centres = [20, 70, 120, 170, 220];
const sizes = (at: number): number[] => centres.map((c) => 30 * bump(at - c, 100));

describe("swell", () => {
  it("is full under the pointer and gone at the reach", () => {
    assert.equal(bump(0, 100), 1);
    assert.ok(Math.abs(bump(50, 100) - 0.5) < 1e-9);
    assert.equal(bump(-100, 100), 0);
    assert.equal(bump(400, 100), 0);
  });

  it("keeps the icon under the pointer there, and never lets two overlap", () => {
    for (let at = 0; at <= 240; at += 3) {
      const extra = sizes(at);
      const before = grown(at, centres, extra, 50);
      const where = centres.map((c) => c + grown(c, centres, extra, 50) - before);
      const under = nearest(at, centres);
      assert.ok(Math.abs(where[under] - at) <= (40 + extra[under]) / 2 + 5);
      for (let i = 1; i < where.length; i++) {
        const gap = where[i] - where[i - 1] - (40 + extra[i]) / 2 - (40 + extra[i - 1]) / 2;
        assert.ok(Math.abs(gap - 10) < 1e-9);
      }
    }
  });

  it("springs to where it's sent and then stops", () => {
    const amount = { value: 0, speed: 0 };
    let frames = 0;
    while (ease(amount, 1, 1 / 60)) assert.ok(++frames < 120);
    assert.deepEqual(amount, { value: 1, speed: 0 });
  });

  it("goes along the row by arrow, the other way in right to left, and down a column", () => {
    assert.equal(moveTo("ArrowRight", 4, 5, false, false), 0);
    assert.equal(moveTo("ArrowRight", 1, 5, false, true), 0);
    assert.equal(moveTo("ArrowDown", 1, 5, true, true), 2);
    assert.equal(moveTo("ArrowDown", 1, 5, false, false), null);
    assert.equal(moveTo("End", 0, 5, true, false), 4);
  });
});
