import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createPointerTrail } from "./velocity";

describe("pointer trail", () => {
  it("measures px/s over the samples of the last 80ms", () => {
    const trail = createPointerTrail();
    trail.push(0, 0, 0); // too old: left out
    trail.push(100, 50, 100);
    trail.push(120, 40, 140);
    trail.measure(150);
    assert.equal(trail.vx, 500);
    assert.equal(trail.vy, -250);
  });

  it("is zero with one sample, a rested pointer or too short a span", () => {
    const trail = createPointerTrail();
    trail.push(0, 0, 0);
    trail.measure(0);
    assert.equal(trail.vx, 0);
    trail.push(10, 0, 5);
    trail.measure(5);
    assert.equal(trail.vx, 0);
    trail.push(20, 0, 20);
    trail.measure(81);
    assert.equal(trail.vx, 0);
    trail.measure(80);
    assert.equal(trail.vx, 1000);
  });

  it("keeps six samples and forgets them on clear", () => {
    const trail = createPointerTrail();
    for (let i = 0; i < 9; i++) trail.push(i * i, 0, i * 10);
    assert.equal(trail.count, 6);
    trail.measure(80);
    assert.equal(trail.vx, 1100); // from sample 3 (9px at 30ms) to sample 8 (64px at 80ms)
    trail.clear();
    assert.equal(trail.count, 0);
  });
});
