import assert from "node:assert/strict";
import { it } from "node:test";
import { dragged, lands } from "./drag";

it("a drag follows the finger and stops at both ends", () => {
  assert.equal(dragged(false, 9, 18), 0.5);
  assert.equal(dragged(true, -9, 18), 0.5);
  assert.equal(dragged(false, -9, 18), 0);
  assert.equal(dragged(true, 40, 18), 1);
  assert.equal(dragged(true, 5, 0), 1);
});

it("it settles on the nearer side", () => {
  assert.equal(lands(0.6, false), true);
  assert.equal(lands(0.4, true), false);
  assert.equal(lands(0.5, true), true);
  assert.equal(lands(0.5, false), false);
});
