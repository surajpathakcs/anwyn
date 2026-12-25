import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { branches, branchThings, leafPath } from "./branches";
import { heightAt, ridges, ridgeThings } from "./ridges";
import { limitFor, limitOf, luminance, MOST } from "./shared";

describe("what a backdrop is made of", () => {
  it("is the same for the same seed, and another picture for another", () => {
    assert.deepEqual(branches(3, 1200), branches(3, 1200));
    assert.notDeepEqual(branches(3, 1200), branches(4, 1200));
    assert.deepEqual(ridges(3), ridges(3));
    assert.notDeepEqual(ridges(3), ridges(4));
  });
  it("never has more than the drawing has room for, and keeps its branches as the page grows", () => {
    for (const width of [0, 320, 1600, 9000]) {
      const { a, b } = branchThings(1, width);
      assert.ok(a.length === b.length && a.length <= MOST * 4 && a.length > 0);
      assert.deepEqual(a, branchThings(1, 9000).a.slice(0, a.length));
    }
    assert.ok(ridgeThings(1).a.length <= MOST * 4);
  });
  it("draws shapes without a hole in the numbers, whatever the seed", () => {
    for (const seed of [0, 1, -5, 1.5, 1e9]) {
      assert.ok(branches(seed, 1600).every((branch) => /^M[-\d. LMQZ]+$/.test(leafPath(branch))));
      assert.ok(ridges(seed).every((ridge) => Number.isFinite(heightAt(ridge, 800))));
    }
  });
});

describe("the ground behind text", () => {
  const ratio = (a: number, b: number): number => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  it("counts light as WCAG does", () => {
    assert.equal(luminance(255, 255, 255), 1);
    assert.ok(Math.abs(luminance(119, 119, 119) - 0.184) < 0.001);
  });
  it("has 4.5 to 1 at its limit for any colour of text that can have it", () => {
    for (let ink = 0; ink <= 1; ink += 0.01) {
      const [limit, side] = limitFor(ink);
      assert.ok(ratio(ink, limit) >= 4.5, `text of ${ink.toFixed(2)}: ${String(ratio(ink, limit))}`);
      assert.equal(side, limit > ink ? 1 : -1);
    }
  });
  it("is right for every colour on one side, and for the most when there are both", () => {
    const black = { light: 0, much: 5 };
    const grey = { light: 0.1, much: 1 };
    const white = { light: 1, much: 5.5 };
    assert.deepEqual(limitOf([black, grey]), { limit: limitFor(0.1), clash: false });
    assert.deepEqual(limitOf([black, grey, white]), { limit: limitFor(0.1), clash: true });
    assert.deepEqual(limitOf([black, white]), { limit: limitFor(1), clash: true });
    assert.deepEqual(limitOf([]), { limit: [0, 1], clash: false });
  });
});
