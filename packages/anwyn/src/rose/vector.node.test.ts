import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { camera, cross, LIGHT, mul, norm, rotZ } from "./vector";

const near = (a: readonly number[], b: readonly number[]) => {
  assert.equal(a.length, b.length);
  a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) < 1e-9, `${i}: ${x} is not ${b[i]}`));
};

describe("vectors and matrices", () => {
  it("normalises, leaving zero as zero", () => {
    near(norm([3, 0, 4]), [0.6, 0, 0.8]);
    near(norm([0, 0, 0]), [0, 0, 0]);
    assert.ok(Math.abs(Math.hypot(...LIGHT) - 1) < 1e-9);
  });
  it("crosses x and y into z", () => {
    near(cross([1, 0, 0], [0, 1, 0]), [0, 0, 1]);
  });
  it("adds two turns about one axis", () => {
    near(mul(rotZ(0.3), rotZ(0.4)), rotZ(0.7));
  });
  it("looking straight down, the screen shows x right and y up", () => {
    near(camera(0, Math.PI / 2), [1, 0, 0, 0, 1, 0, 0, 0, 1]);
  });
});
