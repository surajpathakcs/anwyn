import assert from "node:assert/strict";
import { it } from "node:test";
import { copiesFor, wrap } from "./wrap";

it("wrap goes round from either side", () => {
  assert.equal(wrap(250, 100), 50);
  assert.equal(wrap(-30, 100), 70);
  assert.equal(wrap(-200, 100) + 0, 0);
  assert.equal(wrap(40, 0), 0);
});

it("there are enough copies to leave no hole", () => {
  assert.equal(copiesFor(800, 1000), 2);
  assert.equal(copiesFor(800, 300), 4);
  assert.equal(copiesFor(800, 0), 2);
  assert.equal(copiesFor(8000, 1), 40);
});
