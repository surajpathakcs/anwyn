import assert from "node:assert/strict";
import { it } from "node:test";
import { hold, resist, zoomAt, REST } from "./view";

const picture = { width: 400, height: 500 };
const stage = { width: 1000, height: 600 };

it("zoomAt keeps the point under the finger, within the edges", () => {
  const view = zoomAt(REST, { x: 100, y: 100 }, 3, picture, stage);
  assert.deepEqual(view, { scale: 3, x: -100, y: -200 });
  assert.deepEqual(zoomAt(view, { x: 0, y: 0 }, 0.5, picture, stage), REST);
  assert.equal(zoomAt(REST, { x: 0, y: 0 }, 99, picture, stage).scale, 4);
});

it("hold keeps a photo narrower than the window in the middle", () => {
  assert.deepEqual(hold({ scale: 2, x: 300, y: -900 }, picture, stage), { scale: 2, x: 0, y: -200 });
});

it("resist slows what goes past its limit", () => {
  assert.equal(resist(40, 100), 40);
  assert.equal(resist(-160, 100), -120);
});
