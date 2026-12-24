import assert from "node:assert/strict";
import { it } from "node:test";
import { nearest, starsIn, toShown, toStep, wordFor } from "./steps";

it("starsIn keeps to whole stars, and to a number that can be drawn", () => {
  assert.deepEqual([5, 0, -3, 4.6, 1000, NaN].map(starsIn), [5, 1, 1, 5, 100, 5]);
});

it("toStep rounds to what can be given", () => {
  assert.deepEqual(
    [3, 3.4, 9, 0.2, 0, -1, null, undefined, NaN].map((value) => toStep(value, 5, false)),
    [3, 3, 5, 1, null, null, null, null, null],
  );
  assert.deepEqual(
    [3.3, 0.1, 4.8].map((value) => toStep(value, 5, true)),
    [3.5, 0.5, 5],
  );
});

it("toShown keeps every part of a star, and 0", () => {
  assert.deepEqual(
    [4.3, 0, 7, -1, null, NaN].map((value) => toShown(value, 5)),
    [4.3, 0, 5, 0, null, null],
  );
});

it("wordFor takes the word of the star that is being filled", () => {
  const words = ["Poor", "Fair", "Good"];
  assert.deepEqual(
    [null, 0, 0.5, 1, 1.5, 3, 5].map((value) => wordFor(words, value)),
    [-1, -1, 0, 0, 1, 2, 2],
  );
  assert.equal(wordFor(undefined, 3), -1);
  assert.equal(wordFor([], 3), -1);
});

it("nearest finds the row first, then the star, and never leaves the ends", () => {
  const box = (left: number, top: number) => ({ left, right: left + 40, top, bottom: top + 40 });
  const boxes = [box(0, 0), box(40, 0), box(80, 0), box(0, 40)];
  assert.equal(nearest(boxes, 60, 20), 1);
  assert.equal(nearest(boxes, -90, 20), 0);
  assert.equal(nearest(boxes, 900, -300), 2);
  assert.equal(nearest(boxes, 110, 70), 3);
  assert.equal(nearest([], 0, 0), -1);
});
