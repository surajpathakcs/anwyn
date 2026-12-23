import assert from "node:assert/strict";
import { it } from "node:test";
import { between, glide, landing, nearest, stops } from "./settle";

const points = [0, 300, 600, 900];

it("lands on the nearest slide when let go gently", () => {
  assert.equal(nearest(points, 440), 1);
  assert.equal(landing(points, 460, 0), 2);
  assert.equal(landing(points, 320, 100), 1);
});

it("moves on at least one slide when flicked, and further when thrown hard", () => {
  assert.equal(landing(points, 20, 400), 1);
  assert.equal(landing(points, 580, -400), 1);
  assert.equal(landing(points, 20, 3000), 2);
  assert.equal(landing(points, 900, 900), 3);
  assert.equal(landing(points, 0, -900), 0);
});

it("says how far between two slides it is", () => {
  assert.equal(between(points, 450), 1.5);
  assert.equal(between(points, -20), 0);
  assert.equal(between(points, 2000), 3);
});

it("counts the places it can rest", () => {
  assert.equal(stops([0, 200, 400, 500, 500, 500], 500), 4);
  assert.equal(stops(points, 900), 4);
  assert.equal(stops([0, 0, 0], 0), 1);
});

it("glides to rest without passing the place", () => {
  const state = { at: 0, speed: 0 };
  let far = 0;
  let frames = 0;
  while (!glide(state, 300, 1 / 60) && frames++ < 200) far = Math.max(far, state.at);
  assert.ok(frames < 60 && far <= 300);
  assert.equal(state.at, 300);
});
