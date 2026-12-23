import assert from "node:assert/strict";
import { it } from "node:test";
import { covering, depthOf, lift, tails } from "./pile";

it("cards stop a step lower each, up to five steps", () => {
  assert.deepEqual([0, 3, 5, 9].map(lift), [0, 3, 5, 5]);
});

it("tails bring every lower edge level, so the pile lets go at once", () => {
  assert.deepEqual(tails([96, 108, 120], [400, 400, 400]), [24, 12, 0]);
  assert.deepEqual(tails([96, -200], [400, 900]), [204, 0]);
});

it("covering runs from 0 to 1 as a card's top goes from one place to the other", () => {
  assert.equal(covering(700, 500, 100), 0);
  assert.equal(covering(300, 500, 100), 0.5);
  assert.equal(covering(0, 500, 100), 1);
  assert.equal(covering(90, 100, 100), 1);
  assert.equal(covering(110, 100, 100), 0);
});

it("a card is pushed by the three after it and no more", () => {
  assert.equal(depthOf([0, 1, 0.5, 0, 0], 0), 1.5);
  assert.equal(depthOf([0, 1, 1, 1, 1], 0), 3);
  assert.equal(depthOf([0, 1, 1], 2), 0);
});
