import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { progress } from "./progress";

const p = (top: number): number => progress(top, 200, 1000, 0.85, 0.45);

describe("progress", () => {
  it("is 0 at the start line, 1 when the bottom reaches the end line", () => {
    assert.equal(p(850), 0);
    assert.equal(p(250), 1);
    assert.equal(p(550), 0.5);
  });
  it("clamps", () => {
    assert.equal(p(2000), 0);
    assert.equal(p(-500), 1);
  });
});
