import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { nextPhase } from "./phase";

describe("nextPhase", () => {
  it("draws in on every show in hover mode, only the first time in always mode", () => {
    assert.equal(nextPhase("hidden", true, false, "hover", true, true), "drawing");
    assert.equal(nextPhase("hidden", true, false, "always", false, true), "drawing");
    assert.equal(nextPhase("hidden", true, false, "always", true, true), "shown");
    assert.equal(nextPhase("leaving", true, false, "hover", true, true), "shown");
  });

  it("is still with reduced motion", () => {
    assert.equal(nextPhase("drawing", true, true, "hover", true, true), "still");
    assert.equal(nextPhase("still", false, true, "hover", true, true), "hidden");
  });

  it("fades out only while on screen", () => {
    assert.equal(nextPhase("shown", false, false, "hover", true, true), "leaving");
    assert.equal(nextPhase("shown", false, false, "hover", true, false), "hidden");
    assert.equal(nextPhase("hidden", false, false, "hover", false, true), "hidden");
  });
});
