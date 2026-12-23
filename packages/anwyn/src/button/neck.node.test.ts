import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { outline } from "./neck";

const pieces = (path: string): number => path.split("M").length - 1;

describe("the liquid button's outline", () => {
  it("is one pill at rest, one shape with a neck, then two", () => {
    assert.equal(
      outline(200, 50, 0, 54),
      "M25.00 0H175.00A25.00 25.00 0 0 1 175.00 50.00H25.00A25.00 25.00 0 0 1 25.00 0Z",
    );
    assert.equal(pieces(outline(200, 50, 30, 54)), 1);
    assert.equal(pieces(outline(200, 50, 54, 54)), 2);
  });

  it("never breaks a number on the way, whatever its size", () => {
    for (const height of [24, 44, 90])
      for (let apart = -8; apart < height * 1.3; apart += 0.25) {
        const path = outline(height * 5, height, apart, height * 1.06);
        assert.doesNotMatch(path, /NaN|Infinity|A-/, `${height} high, ${apart} apart`);
      }
  });

  it("thins steadily to nothing", () => {
    // The neck's curve starts nearer the middle the further it's drawn.
    const joint = (apart: number): number => Number(/0 0 1 [\d.]+ ([\d.]+)A/.exec(outline(200, 50, apart, 54))?.[1]);
    let last = 0;
    for (let apart = 2; apart < 54; apart += 2) {
      assert.ok(joint(apart) >= last);
      last = joint(apart);
    }
  });
});
