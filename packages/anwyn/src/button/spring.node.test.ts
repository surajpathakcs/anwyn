import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { atRest, lean, pull } from "./spring";

describe("the magnet's spring", () => {
  it("overshoots a little, then settles exactly on its target", () => {
    const s = atRest();
    let furthest = 0;
    let steps = 0;
    while (pull(s, 10, -4, 1 / 60)) {
      furthest = Math.max(furthest, s.x);
      assert.ok(++steps < 180);
    }
    assert.ok(furthest > 10.2 && furthest < 13, String(furthest));
    assert.deepEqual(s, { x: 10, y: -4, vx: 0, vy: 0 });
  });
  it("stays steady on slow frames", () => {
    const s = atRest();
    for (let i = 0; i < 100; i++) pull(s, 10, 0, 0.05);
    assert.equal(s.x, 10);
  });
  it("leans toward a near mouse only", () => {
    const box = { width: 100, height: 40 };
    assert.deepEqual(lean(60, 10, box, 0.5, 20), { x: 30, y: 5 });
    assert.deepEqual(lean(71, 10, box, 0.5, 20), { x: 0, y: 0 });
    assert.deepEqual(lean(60, 41, box, 0.5, 20), { x: 0, y: 0 });
  });
});
