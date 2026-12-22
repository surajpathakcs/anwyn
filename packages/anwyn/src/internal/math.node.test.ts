import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { clamp, hash32, mulberry32, smoothstep } from "./math";
import { coverCrop } from "./image";

describe("math", () => {
  it("clamps", () => {
    assert.equal(clamp(-1), 0);
    assert.equal(clamp(2), 1);
    assert.equal(clamp(5, 0, 10), 5);
  });
  it("smoothsteps", () => {
    assert.equal(smoothstep(0, 1, 0.5), 0.5);
    assert.equal(smoothstep(0, 1, -1), 0);
  });
  it("mulberry32 is deterministic and in [0, 1)", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    for (let i = 0; i < 1000; i++) {
      const x = a();
      assert.equal(x, b());
      assert.ok(x >= 0 && x < 1);
    }
  });
  it("hash32 is stable", () => {
    assert.equal(hash32("anwyn"), hash32("anwyn"));
    assert.notEqual(hash32("a"), hash32("b"));
  });
  it("coverCrop matches CSS object-fit: cover", () => {
    // 900 × 1100 into a 400 × 400 box, centred: the full width, a centred square of it.
    assert.deepEqual(coverCrop(900, 1100, 400, 400), { sx: 0, sy: 100, sw: 900, sh: 900 });
    // Focus at the top.
    assert.equal(coverCrop(900, 1100, 400, 400, 0.5, 0).sy, 0);
  });
});
