import assert from "node:assert/strict";
import { it } from "node:test";
import { across, canTravel, centred, drift, kept, nextRest, rests } from "./travel";

it("travels only with somewhere to go and a stage that fits", () => {
  assert.equal(canTravel(500, 600, 800), true);
  assert.equal(canTravel(0, 600, 800), false);
  assert.equal(canTravel(500, 900, 800), false);
});

it("goes across by the pace, held at both ends", () => {
  assert.equal(across(200, 1000, 1), 0);
  assert.equal(across(-300, 1000, 2), 600);
  assert.equal(across(-900, 1000, 2), 1000);
});

it("steps from stop to stop", () => {
  const points = rests([40, 340, 940, 1400], 40, 1000);
  assert.deepEqual(points, [0, 300, 900, 1000]);
  assert.equal(nextRest(points, 0, 1), 300);
  assert.equal(nextRest(points, 500, -1), 300);
  assert.equal(nextRest(points, 1000, 1), 1000);
});

it("centres a thing, and keeps the stop in sight over a new measure", () => {
  assert.equal(centred(900, 100, 700, 1000), 600);
  assert.equal(kept([0, 300, 600], [0, 500, 800], 350, 2000), 550);
  assert.equal(kept([], [], 10, 100), 10);
});

it("drifts 4% at most, and none in the middle", () => {
  assert.deepEqual(drift(500, 200, 1000, 0).map(Math.abs), [0, 0]);
  assert.deepEqual(drift(5000, 200, 1000, 9000), [-8, 8]);
});
