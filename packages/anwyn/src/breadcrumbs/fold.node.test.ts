import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fold } from "./fold";

describe("fold", () => {
  const five = [50, 80, 60, 70, 100]; // 360 in all
  it("leaves everything out when there's room, to the pixel", () => {
    assert.equal(fold(five, 30, 360), 0);
    assert.equal(fold(five, 30, 359), 1); // 360 + 30 - 80 = 310
  });
  it("folds from the second on, one at a time", () => {
    assert.equal(fold(five, 30, 310), 1);
    assert.equal(fold(five, 30, 309), 2); // 250
    assert.equal(fold(five, 30, 249), 3); // 180
  });
  it("never folds the first or the last", () => {
    assert.equal(fold(five, 30, 0), 3);
    assert.equal(fold([50, 100], 30, 10), 0);
    assert.equal(fold([50], 30, 10), 0);
    assert.equal(fold([], 30, 0), 0);
  });
  it("goes on when a crumb is narrower than the dots that take its place", () => {
    assert.equal(fold([50, 10, 90, 50], 30, 195), 2);
  });
});
