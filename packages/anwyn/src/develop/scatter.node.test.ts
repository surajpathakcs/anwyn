import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { scatter } from "./scatter";

const decimals = (v: number): boolean => Math.abs(Math.round(v * 100) - v * 100) < 1e-9;

describe("scatter", () => {
  it("is a pure function of seed and key", () => {
    assert.deepEqual(scatter(1, "a.jpg"), scatter(1, "a.jpg"));
  });

  it("stays within its limits with at most two decimals", () => {
    for (let i = 0; i < 1000; i++) {
      const j = scatter(1, `photo-${i}`);
      assert.ok(Math.abs(j.jx) <= 8 && Math.abs(j.jy) <= 6);
      assert.ok(Math.abs(j.rot) >= 1.2 && Math.abs(j.rot) <= 6.5);
      assert.ok(decimals(j.jx) && decimals(j.jy) && decimals(j.rot));
    }
  });

  it("changes with the seed", () => {
    assert.notDeepEqual(scatter(1, "a"), scatter(2, "a"));
  });
});
