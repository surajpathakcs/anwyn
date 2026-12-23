import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { breathe, glide, type Glide } from "./glide";

describe("glide", () => {
  it("never goes back or past, whatever steps arrive", () => {
    const spring: Glide = { x: 0, v: 0 };
    for (const target of [5, 80, 81, 81.5, 99, 99.1, 100]) {
      for (let frame = 0; frame < 7; frame++) {
        const before = spring.x;
        glide(spring, target, frame % 3 ? 1 / 60 : 0.05);
        assert.ok(spring.x >= before && spring.x <= target, `${before} to ${spring.x}, aiming at ${target}`);
      }
    }
  });
  it("arrives exactly, from either side", () => {
    for (const [from, to] of [
      [0, 100],
      [70, 20],
    ]) {
      const spring: Glide = { x: from, v: 0 };
      let frames = 0;
      while (!glide(spring, to, 1 / 60)) assert.ok(++frames < 200);
      assert.deepEqual(spring, { x: to, v: 0 });
    }
  });
  it("keeps the breathing piece on the track", () => {
    for (let t = 0; t < 8; t += 0.05) {
      const [from, to] = breathe(t);
      assert.ok(from >= 0 && to <= 100 && to - from >= 16);
    }
  });
});
