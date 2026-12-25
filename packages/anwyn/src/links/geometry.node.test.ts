import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { lineOf, measure, pathOf, pointAt, ports, sagOf, sidesOf, STEPS, type Box } from "./geometry";

const box = (x: number, y: number, w = 100, h = 60): Box => ({ x, y, w, h });

describe("where a link goes", () => {
  it("leaves by the sides that look at each other", () => {
    const a = box(0, 0);
    assert.deepEqual(sidesOf(a, box(300, 200)), [
      [1, 0],
      [-1, 0],
    ]);
    assert.deepEqual(sidesOf(box(300, 0), a), [
      [-1, 0],
      [1, 0],
    ]);
    assert.deepEqual(sidesOf(a, box(20, 200)), [
      [0, 1],
      [0, -1],
    ]);
    assert.deepEqual(sidesOf(box(20, 200), a), [
      [0, -1],
      [0, 1],
    ]);
  });

  it("doesn't change its mind over a pixel", () => {
    const a = box(0, 0);
    assert.deepEqual(sidesOf(a, box(124, 160))[0], [0, 1]);
    assert.deepEqual(sidesOf(a, box(124, 160), [1, 0])[0], [1, 0]);
  });

  it("ties several to one side in the order of where they go, on the node", () => {
    const at = ports(box(0, 0), [1, 0], [500, -200, 100]);
    assert.ok(at[1][1] < at[2][1] && at[2][1] < at[0][1]);
    assert.ok(at.every(([x, y]) => x === 0.5 && Math.abs(y) < 0.5));
    assert.deepEqual(ports(box(0, 0), [0, -1], [7]), [[0, -0.5]]);
    // A node with no room at all.
    assert.ok(
      ports(box(0, 0, 0, 0), [1, 0], [1, 2])
        .flat()
        .every(Number.isFinite),
    );
  });

  it("begins and ends at its ends, in every shape and direction", () => {
    for (const shape of ["thread", "curve", "step"] as const)
      for (const [bx, by] of [
        [200, 90],
        [-200, 90],
        [200, 0],
        [0, 0],
        [3, 200],
      ]) {
        const way = Math.abs(bx) > Math.abs(by) ? ([Math.sign(bx), 0] as const) : ([0, 1] as const);
        const line = lineOf(shape, 0, 0, bx, by, way, sagOf(bx, by));
        assert.ok(line.every(Number.isFinite));
        assert.deepEqual(
          [...line.slice(0, 2), ...line.slice(-2)].map((n) => Math.round(n)),
          [0, 0, bx, by],
        );
      }
  });

  it("hangs lowest in the middle, and straight when it goes straight down", () => {
    const line = lineOf("thread", 0, 0, 200, 0, [1, 0], sagOf(200, 0));
    assert.equal(Math.max(...line.filter((_, i) => i % 2)), line[STEPS + 1]);
    assert.ok(line[STEPS + 1] > 30);
    assert.equal(sagOf(0, 300), 0);
  });

  it("cuts a part out by length", () => {
    const line = [0, 0, 100, 0, 100, 50];
    const lengths = measure(line);
    assert.deepEqual(lengths, [0, 100, 150]);
    assert.deepEqual(pointAt(line, lengths, 125), [100, 25]);
    assert.equal(pathOf(line, lengths, 50, 125), "M50 0L100 0L100 25");
    assert.equal(pathOf(line, lengths, 160, 200), "");
    assert.equal(pathOf(line, lengths, -30, 0), "");
  });
});
