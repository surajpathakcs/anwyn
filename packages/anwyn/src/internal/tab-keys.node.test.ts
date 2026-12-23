import assert from "node:assert/strict";
import { it } from "node:test";
import { moveTo } from "./tab-keys";

it("moveTo goes round the ends and follows the reading direction", () => {
  assert.equal(moveTo("ArrowRight", 2, 3, false), 0);
  assert.equal(moveTo("ArrowLeft", 0, 3, false), 2);
  assert.equal(moveTo("ArrowRight", 0, 3, true), 2);
  assert.equal(moveTo("Home", 2, 3, false), 0);
  assert.equal(moveTo("End", 0, 3, false), 2);
  assert.equal(moveTo("a", 0, 3, false), null);
});
