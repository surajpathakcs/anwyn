import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mulberry32 } from "../internal/math";
import {
  computeGrid,
  createField,
  createPointer,
  drawFrame,
  drawFull,
  fillRect,
  scatter,
  stepField,
  type Field,
} from "./field";

function make(W: number, H: number, cell = 6, dpr = 1, spill = 8): Field {
  const grid = computeGrid(W, H, cell);
  const n = grid.cols * grid.rows;
  const colours = new Uint8ClampedArray(n * 4).fill(200);
  const width = Math.round((W + 2 * spill) * dpr);
  const height = Math.round((H + 2 * spill) * dpr);
  const image = { data: new Uint8ClampedArray(width * height * 4), width, height };
  return createField(grid, W, H, spill, dpr, 1, colours, image, mulberry32(1));
}
const H60 = 1 / 60;

describe("grid", () => {
  it("480 x 600 at cell 6 is 80 x 100", () => {
    const g = computeGrid(480, 600, 6);
    assert.equal(g.cols, 80);
    assert.equal(g.rows, 100);
    assert.equal(g.cols * g.rows, 8000);
  });
  it("a huge picture grows the cell to keep 40,000 squares or fewer", () => {
    const g = computeGrid(3000, 3000, 6);
    assert.ok(g.size > 6);
    assert.ok(g.cols * g.rows <= 40_000);
  });
});

describe("physics", () => {
  it("a displaced square returns exactly home and the field goes quiet", () => {
    const f = make(60, 60);
    const p = createPointer();
    f.ox[5] = 30;
    f.moving[5] = 1;
    for (let i = 0; i < 120; i++) stepField(f, H60, p);
    assert.equal(f.ox[5], 0);
    assert.equal(f.oy[5], 0);
    assert.equal(stepField(f, H60, p), false);
  });
  it("the pointer pushes squares away, and only within the radius", () => {
    const f = make(400, 400);
    const p = createPointer();
    const i = 20 * f.cols + 20;
    p.active = true;
    p.x = f.centreX[i] - 10;
    p.y = f.centreY[i];
    stepField(f, H60, p);
    assert.ok(f.vx[i] > 0 || f.rnd[i] > 0.9, "pushed away from the pointer (+x)");
    const far = 40 * f.cols + 40;
    p.x = f.centreX[far] - f.radius / 0.6 - 5;
    p.y = f.centreY[far];
    const before = f.vx[far];
    stepField(f, H60, p);
    assert.equal(f.vx[far], before);
  });
  it("scatter then 300 steps leaves every square home and nothing moving", () => {
    const f = make(120, 160);
    const p = createPointer();
    scatter(f, 60, 80, 1, mulberry32(7));
    for (let i = 0; i < 300; i++) stepField(f, H60, p);
    for (let i = 0; i < f.n; i++) {
      assert.equal(f.ox[i], 0);
      assert.equal(f.oy[i], 0);
      assert.equal(f.moving[i], 0);
    }
  });
});

describe("drawing", () => {
  it("fillRect clips to the region", () => {
    const u = new Uint32Array(100);
    fillRect(u, 10, -2, -2, 6, 6, 7, 0, 0, 10, 10);
    assert.equal(u.filter((x) => x === 7).length, 16);
    u.fill(0);
    fillRect(u, 10, 2, 2, 6, 6, 7, 4, 4, 6, 6);
    assert.equal(u.filter((x) => x === 7).length, 4);
    u.fill(0);
    fillRect(u, 10, 20, 20, 3, 3, 7, 0, 0, 10, 10);
    assert.equal(u.filter((x) => x === 7).length, 0);
  });
  it("a frame draw matches a full draw once everything has settled", () => {
    const f = make(100, 100);
    const p = createPointer();
    drawFull(f);
    const rest = f.u32.slice();
    scatter(f, 50, 50, 0.3, mulberry32(3));
    for (let k = 0; k < 400; k++) {
      stepField(f, H60, p);
      drawFrame(f);
    }
    drawFrame(f);
    assert.deepEqual(f.u32, rest);
  });
});
