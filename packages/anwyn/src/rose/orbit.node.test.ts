import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { coast, createOrbit, halt, lean, turnBy } from "./orbit";

describe("orbit", () => {
  it("turns by a drag and keeps coasting until halted", () => {
    const o = createOrbit();
    turnBy(o, 10, 0);
    assert.equal(o.turnV, 0.08);
    assert.ok(Math.abs(o.turn - 0.23) < 1e-12);
    coast(o, 1);
    assert.ok(Math.abs(o.turn - 0.31) < 1e-12);
    assert.ok(Math.abs(o.turnV - 0.0752) < 1e-12);
    halt(o);
    coast(o, 1);
    assert.ok(Math.abs(o.turn - 0.31) < 1e-12);
  });
  it("won't tip past its limits, and eases the lean", () => {
    const o = createOrbit();
    turnBy(o, 0, 1000);
    assert.equal(o.tilt, 1.35);
    lean(o, 1, 1, 1);
    assert.ok(Math.abs(o.leanX - 0.0175) < 1e-12);
    assert.ok(Math.abs(o.leanY + 0.006) < 1e-12);
  });
});
