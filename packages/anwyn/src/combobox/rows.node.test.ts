import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { step } from "./rows";

const rows = (pattern: string): { disabled: boolean }[] => Array.from(pattern, (one) => ({ disabled: one === "x" }));

describe("step", () => {
  it("goes over disabled rows", () => {
    assert.equal(step(rows("oxxo"), 0, 1), 3);
    assert.equal(step(rows("oxxo"), 3, -1), 0);
    assert.equal(step(rows("xoxo"), -1, 1), 1);
    assert.equal(step(rows("oxox"), -1, -1), 2);
  });

  it("stops at the ends", () => {
    assert.equal(step(rows("ooo"), 2, 1), 2);
    assert.equal(step(rows("xoo"), 1, -1), 1);
    assert.equal(step(rows("oooo"), 1, 8), 3);
    assert.equal(step(rows("oooo"), 2, -8), 0);
  });

  it("has nowhere to be when there are none", () => {
    assert.equal(step([], -1, 1), -1);
    assert.equal(step(rows("xx"), 0, 1), -1);
  });
});
