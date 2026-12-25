import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createSway, spring } from "./sway";

const flat = (): number[] => Array.from({ length: 82 }, (_, i) => (i % 2 ? 0 : i * 2.5));
const middle = (sway: ReturnType<typeof createSway>): number => {
  const line = flat();
  sway.bend(line, 1);
  return line[41];
};

describe("a thread with a little weight", () => {
  it("stays behind when its ends move, swings past, and comes to rest exactly where it hangs", () => {
    const sway = createSway();
    sway.shift(0, 40, 0, 40, 0, 200);
    assert.ok(middle(sway) < -30, "the middle hasn't come along yet");
    let most = -Infinity;
    let frames = 0;
    while (sway.step(1 / 60, 200)) {
      most = Math.max(most, middle(sway));
      assert.ok(++frames < 400, "it never came to rest");
    }
    assert.ok(most > 3 && most < 30, `swung ${most}px past`);
    assert.deepEqual(((line) => (sway.bend(line, 1), line))(flat()), flat());
  });

  it("never moves its ends, and can't be left behind further than a thread would stretch", () => {
    const sway = createSway();
    sway.shift(4000, 0, 4000, 900, 0, 200);
    const line = flat();
    sway.bend(line, 1);
    assert.deepEqual([line[0], line[1], line[80], line[81]], [0, 0, 200, 0]);
    assert.ok(Math.max(...line.map((n, i) => Math.abs(n - flat()[i]))) < 200);
  });

  it("moves the same at 30 frames a second as at 120", () => {
    const [slow, quick] = [30, 120].map((rate) => {
      const sway = createSway();
      sway.shift(0, 40, 0, 40, 0, 200);
      for (let i = 0; i < rate / 2; i++) sway.step(1 / rate, 200);
      return middle(sway);
    });
    assert.ok(Math.abs(slow - quick) < 1, `${slow} and ${quick}`);
  });

  it("springs to where it's told, and stops", () => {
    const it = { at: 0, speed: 0 };
    let most = 0;
    let n = 0;
    while (spring(it, 1, 1 / 60, 11, 0.3) && n++ < 1000) most = Math.max(most, it.at);
    assert.equal(it.at, 1);
    assert.ok(most > 1.1);
  });
});
