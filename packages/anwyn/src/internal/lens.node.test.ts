import assert from "node:assert/strict";
import { it } from "node:test";
import { lensMap } from "./lens";

it("the lens looks inward at every edge, and straight through its middle", () => {
  const [w, h] = [160, 48];
  const map = lensMap(w, h, 24, 20);
  const at = (x: number, y: number): number[] => Array.from(map.subarray((y * w + x) * 4, (y * w + x) * 4 + 2));
  assert.deepEqual(at(80, 24), [128, 128]);
  assert.ok(at(1, 24)[0] > 180, "left looks right");
  assert.ok(at(158, 24)[0] < 76, "right looks left");
  assert.ok(at(80, 0)[1] > 180, "top looks down");
  assert.ok(at(80, 47)[1] < 76, "bottom looks up");
  assert.equal(map.length, w * h * 4);
});
