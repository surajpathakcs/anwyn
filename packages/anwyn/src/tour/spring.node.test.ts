import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { settle } from "./spring";

const at = (value: number): [Float64Array, Float64Array] => [Float64Array.of(value), new Float64Array(1)];

describe("the light's spring", () => {
  it("is all but there in 450 ms, never overshoots, and rests at exactly nothing", () => {
    const [offset, speed] = at(400);
    let ms = 0;
    while (settle(offset, speed, 1 / 60)) {
      assert.ok(offset[0] >= 0);
      ms += 1000 / 60;
      if (ms > 450 && ms < 470) assert.ok(offset[0] < 4, `${offset[0]}`);
      assert.ok(ms < 900, "never rested");
    }
    assert.deepEqual([offset[0], speed[0]], [0, 0]);
  });

  it("keeps its speed when it's sent somewhere else", () => {
    const [offset, speed] = at(100);
    settle(offset, speed, 0.1);
    const was = speed[0];
    assert.ok(was < 0);
    offset[0] += 50;
    settle(offset, speed, 0.001);
    assert.ok(speed[0] < 0 && speed[0] > was * 1.1);
  });

  it("stays steady through a very slow frame", () => {
    const [offset, speed] = at(1000);
    assert.equal(settle(offset, speed, 5), false);
    assert.equal(offset[0], 0);
  });
});
