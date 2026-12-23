import assert from "node:assert/strict";
import { it } from "node:test";
import { groupAt, ink, readingPoint } from "./ink";

const tops = [0, 100, 200];
const heights = [100, 100, 100];

it("ink runs from the first mark to the last entry's end", () => {
  assert.deepEqual(ink(tops, heights, 10, -50), { share: 0, index: -1 });
  assert.deepEqual(ink(tops, heights, 10, 10), { share: 0, index: 0 });
  assert.deepEqual(ink(tops, heights, 10, 155), { share: 0.5, index: 1 });
  assert.deepEqual(ink(tops, heights, 10, 900), { share: 1, index: 2 });
  assert.deepEqual(ink([], [], 10, 900), { share: 0, index: -1 });
  assert.deepEqual(ink([0], [50], 10, 20), { share: 0.25, index: 0 });
});

it("the reading point goes down to the bottom as the page runs out", () => {
  assert.equal(readingPoint(1000, 5000), 600);
  assert.equal(readingPoint(1000, 100), 900);
  assert.equal(readingPoint(1000, 0), 1000);
});

it("the year beside you is the last group to have come up to the line", () => {
  assert.equal(groupAt([0, 300, 600], -10), 0);
  assert.equal(groupAt([0, 300, 600], 300), 1);
  assert.equal(groupAt([0, 300, 600], 999), 2);
});
