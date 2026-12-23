import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createTrail, leaves } from "./throw";

describe("throwing", () => {
  it("takes the speed from the last moments only", () => {
    const trail = createTrail(0);
    trail.add(500, 100);
    trail.add(520, 110);
    trail.add(540, 120);
    assert.equal(trail.speed(545), 500);
  });
  it("still has a speed when a flick arrives as one late move", () => {
    const trail = createTrail(0);
    trail.add(100, 60);
    assert.equal(trail.speed(102), 600);
  });
  it("is still when the hand stopped before letting go, or never moved", () => {
    const trail = createTrail(0);
    assert.equal(trail.speed(10), 0);
    trail.add(20, 60);
    assert.equal(trail.speed(400), 0);
  });
  it("leaves when it's far enough out or thrown, and never when pulled in", () => {
    assert.equal(leaves(150, 0, 300), true);
    assert.equal(leaves(100, 0, 300), false);
    assert.equal(leaves(30, 900, 300), true);
    assert.equal(leaves(150, -900, 300), false);
    assert.equal(leaves(-5, 9000, 300), false);
  });
});
