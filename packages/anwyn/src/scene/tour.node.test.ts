import assert from "node:assert/strict";
import { it } from "node:test";
import { planStops, restLeft, tourAt } from "./tour";

it("plans one screen at a time, and joins a small last step", () => {
  assert.deepEqual(planStops(undefined, 1500, 700), [0, 700, 1500]);
  assert.deepEqual(planStops(undefined, 1800, 700), [0, 700, 1400, 1800]);
  assert.deepEqual(planStops(undefined, 0, 700), [0]);
});

it("keeps given stops in order, inside the page, from its top", () => {
  assert.deepEqual(planStops([900, 300, 300, 5000, NaN, -4], 1000, 700), [0, 300, 900, 1000]);
  assert.deepEqual(planStops([], 1000, 700), [0]);
});

it("rests, moves on, goes back and starts again", () => {
  const stops = [0, 500, 900];
  assert.equal(tourAt(stops, 0), 0);
  assert.equal(tourAt(stops, 1900), 0);
  assert.equal(tourAt(stops, 2850), 250);
  assert.equal(tourAt(stops, 3800), 500);
  assert.equal(tourAt(stops, 9400), 900);
  assert.equal(tourAt(stops, 9500 + 1300), 450);
  assert.equal(tourAt(stops, 12_100), 0);
  assert.equal(tourAt(stops, 12_100 + 2850), 250);
});

it("never jumps", () => {
  const stops = [0, 500, 900];
  for (let t = 0; t < 25_000; t += 16) assert.ok(Math.abs(tourAt(stops, t + 16) - tourAt(stops, t)) < 24, `at ${t} ms`);
});

it("knows how long it rests", () => {
  const stops = [0, 500];
  assert.equal(restLeft(stops, 0), 1900);
  assert.equal(restLeft(stops, 1000), 900);
  assert.equal(restLeft(stops, 2000), 0);
  assert.equal(restLeft(stops, 3800), 1900);
  assert.equal(restLeft(stops, 6000), 0);
  assert.equal(restLeft([0], 50), Infinity);
});
