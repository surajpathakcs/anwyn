import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { clipBar, outline, textBars, type Bar, type Words } from "./bars";

const run = (x: number, y: number, w: number, block = 0, size = 16): Words => ({ x, y, w, h: 20, size, block });

describe("textBars", () => {
  it("joins the runs of one line, and keeps lines, columns and blocks apart", () => {
    const bars = textBars([
      run(0, 0, 50),
      run(54, 0, 30),
      run(0, 24, 40),
      run(200, 24, 40), // the same block, but a column away
      run(84, 0, 30, 1),
    ]);
    assert.deepEqual(
      bars.map(({ x, w }) => [x, w]),
      [
        [0, 84],
        [0, 40],
        [200, 40],
        [84, 30],
      ],
    );
  });

  it("reads right to left as well", () => {
    const [bar, ...others] = textBars([run(60, 0, 40), run(10, 0, 46)]);
    assert.equal(others.length, 0);
    assert.deepEqual([bar.x, bar.w], [10, 90]);
  });

  it("is as tall as the line's largest letters ask, and round", () => {
    const [bar] = textBars([run(0, 0, 50, 0, 10), run(52, 0, 50, 0, 20)]);
    assert.equal(bar.h, 12.4);
    assert.equal(bar.corners[0], 6.2);
    assert.ok(Math.abs(bar.y + bar.h / 2 - 11.6) < 1e-9);
  });
});

describe("clipBar", () => {
  const card: Bar = { x: 0, y: 0, w: 100, h: 200, corners: [12, 12, 12, 12] };

  it("takes the card's rounding only at the corners it shares", () => {
    const photo: Bar = { x: 0, y: 0, w: 100, h: 80, corners: [0, 0, 0, 0] };
    assert.deepEqual(clipBar(photo, card), { ...photo, corners: [12, 12, 0, 0] });
  });

  it("cuts what sticks out and drops what is outside", () => {
    const wide: Bar = { x: 50, y: 50, w: 100, h: 20, corners: [4, 4, 4, 4] };
    assert.equal(clipBar(wide, card)?.w, 50);
    assert.equal(clipBar({ ...wide, x: 120 }, card), null);
  });
});

it("outline draws every bar, closed", () => {
  const bar: Bar = { x: 0, y: 0, w: 10, h: 4, corners: [2, 2, 2, 2] };
  assert.equal(outline([]), "");
  assert.equal(outline([bar]), "M2 0H8a2 2 0 0 1 2 2V2a2 2 0 0 1 -2 2H2a2 2 0 0 1 -2 -2V2a2 2 0 0 1 2 -2Z");
  assert.equal(outline([bar, bar]).split("Z").length, 3);
});
