import assert from "node:assert/strict";
import { it } from "node:test";
import { progressAt } from "./progress";

it("goes from 0 to 1 over the distance and stays there", () => {
  assert.equal(progressAt(300, 1200), 0);
  assert.equal(progressAt(0, 1200), 0);
  assert.equal(progressAt(-600, 1200), 0.5);
  assert.equal(progressAt(-1200, 1200), 1);
  assert.equal(progressAt(-5000, 1200), 1);
});

it("has arrived where there is no distance", () => {
  assert.equal(progressAt(0, 0), 1);
});
