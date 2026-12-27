import assert from "node:assert/strict";
import { test } from "node:test";
import { furthest, puddle } from "./puddle";

/** The points a path is bent towards. */
const points = (path: string): [number, number][] =>
  [...path.matchAll(/Q(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)]);

test("a puddle is a closed outline that keeps to its radius, by as much as it's rough", () => {
  for (let time = 0; time < 6; time += 0.37) {
    const path = puddle(50, 20, 100, 0.1, time, 40);
    assert.match(path, /^M[^MZ]+Z$/);
    for (const [x, y] of points(path)) {
      const far = Math.hypot(x - 50, y - 20);
      assert.ok(far > 87.8 && far < 112.2, `${far}`);
    }
  }
});

test("without waves it's round, and ends where it began", () => {
  const path = puddle(0, 0, 40, 0, 3, 40);
  for (const [x, y] of points(path)) assert.ok(Math.abs(Math.hypot(x, y) - 40) < 0.1);
  assert.equal(path.slice(1, path.indexOf("Q")), path.slice(0, -1).split(" ").slice(-2).join(" "));
});

test("the furthest corner is the one across", () => {
  assert.equal(furthest(0, 0, 30, 40), 50);
  assert.equal(furthest(30, 40, 30, 40), 50);
  assert.equal(furthest(15, 20, 30, 40), 25);
});
