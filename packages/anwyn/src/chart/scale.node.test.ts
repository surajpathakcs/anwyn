import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { areaPath, monotonePath } from "./path";
import { bands, nearest, niceTicks, resample } from "./scale";

describe("chart scale", () => {
  it("picks round ticks that hold the data", () => {
    assert.deepEqual(niceTicks(0, 87), [0, 25, 50, 75, 100]);
    assert.deepEqual(niceTicks(0, 0.3), [0, 0.1, 0.2, 0.3]);
    assert.deepEqual(niceTicks(0, 0), [0, 0.25, 0.5, 0.75, 1]);
  });
  it("makes bands and snaps to the nearest", () => {
    assert.equal(bands(4, 100).centre(1), 37.5);
    assert.equal(nearest(74, 100, 3, false), 1);
    assert.equal(nearest(76, 100, 3, false), 2);
    assert.equal(nearest(-5, 100, 3, true), 0);
  });
  it("resamples", () => {
    assert.deepEqual(resample([0, 10], 3), [0, 5, 10]);
  });
});

describe("chart path", () => {
  it("passes through the points without overshooting a peak", () => {
    assert.equal(
      monotonePath([
        [0, 0],
        [3, 3],
        [6, 0],
      ]),
      "M0,0C1,1 2,3 3,3C4,3 5,1 6,0",
    );
  });
  it("is empty without points, and closes an area", () => {
    assert.equal(monotonePath([]), "");
    assert.ok(
      areaPath(
        [
          [0, 0],
          [3, 0],
        ],
        [
          [0, 9],
          [3, 9],
        ],
      ).endsWith("Z"),
    );
  });
});
