import assert from "node:assert/strict";
import { test } from "node:test";
import { collapse, gapsBefore, marginPast, marginUnder } from "./spacing";

const sum = (all: number[]): number => all.reduce((a, b) => a + b, 0);

test("the gaps end as those of the things that stay, whichever go", () => {
  for (let set = 0; set < 32; set++) {
    const there = [0, 1, 2, 3, 4].map((i) => (set >> i) & 1);
    assert.equal(sum(gapsBefore(there, 20)), Math.max(0, sum(there) - 1) * 20, there.join());
  }
});

test("the gaps never jump on the way and are never less than nothing", () => {
  let last = 60;
  for (let part = 1; part >= 0; part -= 0.01) {
    const gaps = gapsBefore([part, part, part, part], 20);
    assert.ok(gaps.every((gap) => gap >= 0));
    assert.ok(last - sum(gaps) < 0.7);
    last = sum(gaps);
  }
  assert.deepEqual(gapsBefore([0.5, 1], 20), [0, 10]);
});

test("margins that meet become one", () => {
  assert.equal(collapse(20, 12), 20);
  assert.equal(collapse(20, -12), 8);
  assert.equal(collapse(-20, -12), -20);
});

/** From the thing before to the thing after, round a message of no height with a margin of 20. */
const spaceRound = (before: number, after: number): number =>
  collapse(before, 0) + collapse(marginUnder(20, 0, before, after), after);

test("a shut message leaves what its neighbours have between them without it", () => {
  for (const [before, after] of [
    [20, 20],
    [0, 20],
    [16, 0],
    [30, 12],
    [12, 30],
    [-10, 20],
    [-10, -4],
    [0, 0],
  ])
    assert.equal(spaceRound(before, after), collapse(before, after), `${before} ${after}`);
});

test("an open one has its own margins, and hands on the one before it as it goes", () => {
  assert.equal(marginUnder(20, 1, 16, 16), 20);
  assert.equal(marginPast(20, 1, 16), 20);
  assert.equal(marginPast(20, 0, 16), 16);
});
