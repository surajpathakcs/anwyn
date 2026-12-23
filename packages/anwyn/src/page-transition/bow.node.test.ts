import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { bow } from "./bow";

const points = (by: number): [x: number, y: number][] =>
  Array.from(bow(by).matchAll(/([\d.]+)% ([\d.]+)%/g), ([, x, y]) => [Number(x), Number(y)]);

describe("a bent picture", () => {
  it("is the whole picture when it's flat", () => {
    assert.ok(points(0).every(([, y]) => y === 0 || y === 100));
  });
  it("bends both edges the same way, and never leaves its box", () => {
    for (const by of [0.2, -0.2]) {
      const all = points(by);
      const half = all.length / 2;
      const middle = (half - 1) / 2;
      const top = all[0][1] - all[middle][1];
      const bottom = all[half][1] - all[half + middle][1];
      assert.equal(top, by * 100);
      assert.equal(bottom, by * 100);
      assert.ok(all.every(([x, y]) => x >= 0 && x <= 100 && y >= 0 && y <= 100));
    }
  });
  it("always has as many points, so the browser can move between any two", () => {
    assert.equal(points(0.2).length, points(-0.03).length);
  });
});
