import assert from "node:assert/strict";
import { it } from "node:test";
import { addRows, averageOf } from "./average";

const row = (r: number, g: number, b: number): number[] => [r, g, b, 255, r, g, b, 255];
const ask = (grid: number[], from: number, to: number): number[] => {
  const out = new Float32Array(3);
  averageOf(addRows(grid, 2), from, to, out);
  return [...out].map((v) => Math.round(v * 255));
};

it("gives a plain colour back", () => {
  const plain = [row(200, 100, 0), row(200, 100, 0), row(200, 100, 0)].flat();
  assert.deepEqual(ask(plain, 0, 1), [200, 100, 0]);
  assert.deepEqual(ask(plain, 0.2, 0.7), [200, 100, 0]);
});

it("mixes in linear light: half white is brighter than middle grey", () => {
  const halves = [...row(255, 255, 255), ...row(0, 0, 0)];
  assert.deepEqual(ask(halves, 0, 1), [186, 186, 186]);
  assert.deepEqual(ask(halves, 0, 0.5), [255, 255, 255]);
  assert.deepEqual(ask(halves, 0.5, 1), [0, 0, 0]);
});

it("doesn't fall over at or past the ends", () => {
  const halves = [...row(255, 255, 255), ...row(0, 0, 0)];
  assert.deepEqual(ask(halves, 0.6, 1.8), [0, 0, 0]);
  for (const value of ask(halves, 1, 1)) assert.ok(!Number.isNaN(value));
});
