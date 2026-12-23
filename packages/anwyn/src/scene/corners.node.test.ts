import assert from "node:assert/strict";
import { it } from "node:test";
import { isScreen, layOn } from "./corners";
import type { ScenePoint } from "./types";

type Corners = readonly [ScenePoint, ScenePoint, ScenePoint, ScenePoint];
const laptop: Corners = [
  [492, 130],
  [1053, 171],
  [995, 591],
  [437, 508],
];

/** Where a CSS matrix3d puts a flat point. */
function put(css: string, x: number, y: number): [number, number] {
  const m = css.slice(9, -1).split(",").map(Number);
  const w = m[3] * x + m[7] * y + m[15];
  return [(m[0] * x + m[4] * y + m[12]) / w, (m[1] * x + m[5] * y + m[13]) / w];
}

it("lays the box's corners on the photo's", () => {
  const css = layOn(laptop, 1120, 700);
  assert.ok(css);
  const box = [
    [0, 0],
    [1120, 0],
    [1120, 700],
    [0, 700],
  ];
  box.forEach(([x, y], i) => {
    const [px, py] = put(css, x, y);
    assert.ok(Math.hypot(px - laptop[i][0], py - laptop[i][1]) < 1e-6, `corner ${i}: ${px}, ${py}`);
  });
});

it("is a plain scale for a screen seen straight on", () => {
  const css = layOn(
    [
      [10, 20],
      [110, 20],
      [110, 70],
      [10, 70],
    ],
    200,
    100,
  );
  assert.deepEqual(put(css ?? "", 100, 50), [60, 45]);
});

it("says no to corners no screen can have", () => {
  const [a, b, c, d] = laptop;
  assert.equal(isScreen([a, c, b, d]), false, "crossed");
  assert.equal(isScreen([a, d, c, b]), false, "the other way round");
  assert.equal(isScreen([a, a, c, d]), false, "two in one place");
  assert.equal(
    isScreen([
      [0, 0],
      [1, 1],
      [2, 2],
      [3, 3],
    ]),
    false,
    "on a line",
  );
  assert.equal(layOn([[NaN, 0], b, c, d], 10, 10), null);
  assert.equal(layOn(laptop, 0, 700), null);
});
