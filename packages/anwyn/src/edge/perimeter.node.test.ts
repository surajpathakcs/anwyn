import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { calm, ember, glint, lamp, tide, type Light } from "./lights";
import { ring, spill } from "./paint";
import { perimeterOf, shortWay } from "./perimeter";

const boxes = [
  perimeterOf(320, 180, [18, 18, 18, 18]),
  perimeterOf(900, 44, [999, 999, 999, 999]),
  perimeterOf(120, 400, [0, 40, 0, 10]),
  perimeterOf(0, 0, [0, 0, 0, 0]),
];

describe("the way round", () => {
  it("is as long as the sides and corners are", () => {
    assert.ok(Math.abs(boxes[0].length - (2 * (320 + 180) - 8 * 18 + Math.PI * 36)) < 1e-6);
    assert.ok(Math.abs(boxes[1].length - (2 * (900 - 44) + Math.PI * 44)) < 1e-6);
  });
  it("is walked at one speed, corners and all", () => {
    for (const edge of boxes.slice(0, 3)) {
      for (let s = 0; s < edge.length; s += 3) {
        const [p, q] = [edge.at(s), edge.at(s + 1)];
        const step = Math.hypot(p.x - q.x, p.y - q.y);
        // Across a sharp corner the straight line is shorter than the walk.
        assert.ok(step <= 1 + 1e-6 && step > 0.7, String(step));
      }
    }
  });
  it("only ever turns one way, over the seam too", () => {
    for (const edge of boxes) {
      let last = -Infinity;
      for (let s = -edge.length * 1.5; s < edge.length * 2.5; s += edge.length / 173) {
        const angle = edge.angle(s);
        assert.ok(angle >= last - 1e-6, `${String(s)}: ${String(angle)} after ${String(last)}`);
        last = angle;
      }
      assert.ok(Math.abs(edge.angle(edge.length * 0.3 + edge.length) - edge.angle(edge.length * 0.3) - 360) < 1e-6);
    }
  });
  it("knows the nearest place, and the short way to it", () => {
    const { s, away } = boxes[0].near(0, -120);
    assert.ok(Math.abs(boxes[0].at(s).x) < 0.5 && Math.abs(away - 30) < 0.5);
    assert.equal(shortWay(10, 990, 1000), -20);
    assert.equal(shortWay(990, 10, 1000), 20);
  });
});

describe("the light", () => {
  const fine = (light: Light, edge = boxes[0]): void => {
    for (const run of light.runs) {
      assert.ok(run.length <= 8);
      assert.ok(run[0].alpha < 1e-9 && (run.at(-1)?.alpha ?? 1) < 1e-9, "dark at its ends");
      assert.ok(
        run.every((stop, i) => i === 0 || stop.s >= run[i - 1].s),
        "in order",
      );
      assert.ok((run.at(-1)?.s ?? 0) - run[0].s <= edge.length + 1e-6, "once round at most");
      assert.ok(run.every(({ alpha, heat }) => alpha >= 0 && alpha <= 1 && heat >= 0 && heat <= 1));
    }
    assert.ok(!/NaN|Infinity|\de-/.test(ring(edge, light) + spill(edge, light, 320, 180, 24)));
  };
  it("is sound at any moment, on any box", () => {
    for (const edge of boxes) {
      for (let t = 0; t < 12; t += 0.13) {
        for (const light of [ember(edge, t), tide(edge, t), glint(edge, t * 240)]) fine(light, edge);
      }
      for (const close of [0.1, 0.5, 0.9, 1]) fine(glint(edge, 100, close), edge);
      for (const away of [0, 40, 149, 400]) fine(lamp(edge, 12, away), edge);
      fine(calm(edge), edge);
    }
  });
});
