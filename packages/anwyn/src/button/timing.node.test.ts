import assert from "node:assert/strict";
import { it } from "node:test";
import { MIN_BUSY, ringLeft } from "./timing";

it("ringLeft: nothing for work too quick to show, else the rest of the minimum", () => {
  assert.equal(ringLeft(null, 1000), 0);
  assert.equal(ringLeft(1000, 1000), MIN_BUSY);
  assert.equal(ringLeft(1000, 1120), MIN_BUSY - 120);
  assert.equal(ringLeft(1000, 9000), 0);
});
