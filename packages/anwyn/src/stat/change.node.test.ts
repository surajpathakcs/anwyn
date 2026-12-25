import assert from "node:assert/strict";
import { it } from "node:test";
import { changeOf } from "./change";
import { lineOf } from "./line";

const plain = new Intl.NumberFormat("en-US");

it("says which way, by what share, and whether that's good", () => {
  assert.deepEqual(changeOf(108, 100, plain, "points", "up"), { way: "up", by: "8%", tone: "good" });
  assert.deepEqual(changeOf(92, 100, plain, "points", "up"), { way: "down", by: "8%", tone: "bad" });
  assert.deepEqual(changeOf(92, 100, plain, "points", "down"), { way: "down", by: "8%", tone: "good" });
  assert.deepEqual(changeOf(92, 100, plain, "points"), { way: "down", by: "8%", tone: "plain" });
});

it("gives a percentage's change in points, and the difference when there's no share to give", () => {
  const percent = new Intl.NumberFormat("en-US", { style: "percent" });
  assert.equal(changeOf(0.44, 0.4, percent, "points")?.by, "4 points");
  assert.equal(changeOf(5, 0, plain, "points")?.by, "5");
  assert.equal(changeOf(2, -3, plain, "points")?.by, "5");
  assert.equal(changeOf(100_001, 100_000, plain, "points")?.by, "<0.1%");
});

it("calls figures that are written alike the same, and says nothing of what isn't a number", () => {
  const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
  assert.equal(changeOf(10.2, 10.1, whole, "points", "up")?.way, "same");
  assert.equal(changeOf(Number.NaN, 1, plain, "points"), null);
});

it("draws a line across its box, and none through one point", () => {
  assert.deepEqual(lineOf([1, 3, 2]), { path: "M0 36L50 4L100 20", end: 50 });
  assert.equal(lineOf([4, 4])?.path, "M0 20L100 20");
  assert.equal(lineOf([1, Number.NaN]), null);
});
