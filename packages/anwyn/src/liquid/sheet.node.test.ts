import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createSheet, flow, press, pull, type Sheet } from "./sheet";

const at = (sheet: Sheet, x: number, y: number): [number, number] => {
  const i = (Math.round(y / sheet.cell) * sheet.cols + Math.round(x / sheet.cell)) * 2;
  return [sheet.offsets[i], sheet.offsets[i + 1]];
};
const run = (sheet: Sheet, seconds: number): void => {
  for (let t = 0; t < seconds; t += 1 / 120) flow(sheet, 1 / 120);
};

describe("the liquid sheet", () => {
  it("covers its box whatever the size", () => {
    for (const [w, h] of [
      [390, 700],
      [1440, 800],
      [3840, 1600],
    ]) {
      const { cols, rows, cell } = createSheet(w, h);
      assert.ok((cols - 1) * cell >= w && (rows - 1) * cell >= h);
      assert.ok(cols * rows < 9000);
    }
  });

  it("goes along with the hand, most where the hand is", () => {
    const sheet = createSheet(1000, 600);
    pull(sheet, 500, 300, 1500, 0, 1);
    run(sheet, 0.05);
    const [here] = at(sheet, 500, 300);
    assert.ok(here > 10);
    assert.ok(at(sheet, 700, 300)[0] < here / 3);
    assert.ok(Math.abs(at(sheet, 500, 300)[1]) < 0.01);
  });

  it("opens away from a press", () => {
    const sheet = createSheet(1000, 600);
    press(sheet, 500, 300, 900);
    run(sheet, 0.04);
    assert.ok(at(sheet, 580, 300)[0] > 1 && at(sheet, 420, 300)[0] < -1);
  });

  it("never tears, and comes to rest exactly at home", () => {
    const sheet = createSheet(1000, 600);
    for (let i = 0; i < 60; i++) {
      pull(sheet, 100 + i * 14, 300, 2200, i % 2 ? 2200 : -2200, 1);
      flow(sheet, 1 / 60);
    }
    assert.ok(sheet.offsets.every((px) => Math.abs(px) <= 130));
    let steps = 0;
    while (flow(sheet, 1 / 120)) assert.ok(++steps < 120 * 6, "still moving after six seconds");
    assert.ok(sheet.offsets.every((px) => px === 0));
  });
});
