import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { clamp, decimals, stepped } from "./step";

describe("number maths", () => {
  it("leaves no floating dust", () => {
    assert.equal(stepped(0.1, 1, 0.2), 0.3);
    assert.equal(stepped(0.3, -3, 0.1), 0);
    assert.equal(stepped(1.005, 1, 1), 2.005);
    assert.equal(stepped(0, 3, 1e-7), 3e-7);
  });

  it("counts places", () => {
    assert.deepEqual([1, 0.25, 1e-7, 1.5e-7, 1e21].map(decimals), [0, 2, 7, 8, 0]);
  });

  it("holds in the limits", () => {
    assert.equal(clamp(9, 1, 6), 6);
    assert.equal(stepped(5, 10, 1, 1, 6), 6);
    assert.equal(stepped(1, -1, 1, 1, 6), 1);
  });

  it("starts an empty field at zero, or as near as it may", () => {
    assert.equal(stepped(null, 1, 1), 0);
    assert.equal(stepped(null, -1, 1, 1, 6), 1);
    assert.equal(stepped(null, 1, 1, undefined, -2), -2);
  });
});
