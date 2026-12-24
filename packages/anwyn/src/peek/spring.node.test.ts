import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LEAN } from "./place";
import { follow, leanFor, type Body } from "./spring";

const still = (): Body => ({ x: 0, y: 0, vx: 0, vy: 0 });

describe("the picture's spring", () => {
  it("comes to rest exactly on the point, with hardly any overshoot", () => {
    const body = still();
    let furthest = 0;
    let frames = 0;
    while (follow(body, { x: 400, y: 100 }, 1 / 60)) {
      furthest = Math.max(furthest, body.x);
      assert.ok(++frames < 200, "never rested");
    }
    assert.deepEqual(body, { x: 400, y: 100, vx: 0, vy: 0 });
    assert.ok(furthest < 405);
  });

  it("stays steady through slow frames", () => {
    const body = still();
    for (let i = 0; i < 100; i++) follow(body, { x: 100, y: 0 }, 0.05);
    assert.equal(body.x, 100);
  });

  it("leans with its sideways speed, never more than five degrees", () => {
    assert.equal(leanFor(0), 0);
    assert.ok(leanFor(500) > 0 && leanFor(500) < LEAN);
    assert.equal(leanFor(1e5), LEAN);
    assert.equal(leanFor(-1e5), -LEAN);
  });
});
