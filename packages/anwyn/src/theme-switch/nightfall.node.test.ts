import assert from "node:assert/strict";
import { it } from "node:test";
import { circleFrom } from "./nightfall";

it("the circle reaches the corner furthest from the switch, and no further", () => {
  const box = { left: 900, top: 10, width: 60, height: 40 };
  const { x, y, r } = circleFrom(box, 1000, 700);
  assert.deepEqual([x, y], [930, 30]);
  assert.equal(r, Math.hypot(930, 670));
});
