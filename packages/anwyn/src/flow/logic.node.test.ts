import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { layout, type Joint } from "./layout";
import { around, curve, fit, reveal, zoom, type Box } from "./line";

const size = { width: 200, height: 60 };
const lay = (ids: string[], lines: Joint[], direction: "right" | "down" = "right") =>
  layout(ids, lines, () => size, direction);
const joints = (text: string): Joint[] => text.split(" ").map((pair) => ({ from: pair[0], to: pair[1] }));

describe("the layout", () => {
  it("puts each step after what comes before it", () => {
    const at = lay(["a", "b", "c", "d", "e"], joints("ab ac bd cd de ae"));
    const x = (id: string): number => at.get(id)?.x ?? NaN;
    assert.ok(x("a") < x("b") && x("b") === x("c") && x("c") < x("d") && x("d") < x("e"));
    // The one before two stands between them.
    const y = (id: string): number => at.get(id)?.y ?? NaN;
    assert.equal(y("a"), (y("b") + y("c")) / 2);
    const down = lay(["a", "b"], joints("ab"), "down");
    assert.ok((down.get("b")?.y ?? 0) > 60 && down.get("b")?.x === down.get("a")?.x);
  });

  it("lays out circles, lines to nowhere and steps on their own", () => {
    const at = lay(
      ["a", "b", "c", "z"],
      [...joints("ab bc ca aa"), { from: "a", to: "gone" }, { from: "gone", to: "b" }],
    );
    assert.equal(at.size, 4);
    for (const { x, y } of at.values()) assert.ok(Number.isFinite(x) && Number.isFinite(y));
    assert.equal(lay([], []).size, 0);
  });

  it("never puts one on another, whatever they're joined to", () => {
    let seed = 7;
    const random = (n: number): number => (seed = (seed * 16807) % 2147483647) % n;
    for (let round = 0; round < 60; round++) {
      const ids = Array.from({ length: 2 + random(24) }, (_, i) => `s${String(i)}`);
      const lines = Array.from({ length: random(40) }, () => ({
        from: ids[random(ids.length)],
        to: ids[random(ids.length)],
      }));
      const sizes = new Map(ids.map((id) => [id, { width: 100 + random(200), height: 40 + random(120) }]));
      const sizeOf = (id: string) => sizes.get(id) ?? size;
      const boxes = [...layout(ids, lines, sizeOf, round % 2 ? "right" : "down")].map(([id, place]) => ({
        ...place,
        ...sizeOf(id),
      }));
      boxes.forEach((a, i) =>
        boxes.slice(i + 1).forEach((b) => {
          const apart = a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;
          assert.ok(apart, `round ${String(round)}: ${JSON.stringify([a, b])}`);
        }),
      );
    }
  });

  it("is quick with a long chain and with many steps", () => {
    const ids = Array.from({ length: 5000 }, (_, i) => String(i));
    const start = performance.now();
    lay(
      ids,
      ids.slice(1).map((to, i) => ({ from: ids[i], to })),
    );
    lay(
      ids,
      ids.slice(1).map((to, i) => ({ from: ids[i >> 1], to })),
    );
    assert.ok(performance.now() - start < 1500);
  });
});

describe("lines and what is seen", () => {
  it("draws from one place to the other, forwards and back", () => {
    for (const [a, b] of [
      [
        { x: 0, y: 0 },
        { x: 100, y: 40 },
      ],
      [
        { x: 100, y: 0 },
        { x: 0, y: 0 },
      ],
    ] as const)
      for (const isRight of [true, false]) {
        const { d, middle } = curve(a, b, isRight);
        assert.match(d, new RegExp(`^M${String(a.x)},${String(a.y)}C.* ${String(b.x)},${String(b.y)}$`));
        assert.ok(Number.isFinite(middle.x + middle.y));
      }
  });

  it("shows all of it, zooms about a point, and moves only as far as it must", () => {
    const boxes: Box[] = [
      { x: 0, y: 0, ...size },
      { x: 1000, y: 300, ...size },
    ];
    const all = around(boxes);
    assert.deepEqual(all, { x: 0, y: 0, width: 1200, height: 360 });
    assert.equal(around([]), null);
    const stage = { width: 656, height: 400 };
    const sight = fit({ x: 0, y: 0, width: 1200, height: 360 }, stage, true);
    assert.equal(sight.scale, 0.5);
    assert.equal(fit(boxes[0], stage, true).scale, 1);
    // Too long to be read whole, it starts at the start.
    const start = fit({ x: 0, y: 0, width: 4000, height: 360 }, stage, true, 0.7);
    assert.deepEqual([start.scale, start.x], [0.7, 28]);

    const nearer = zoom(sight, { x: 300, y: 200 }, 1.5);
    const under = (s: typeof sight): number => (300 - s.x) / s.scale;
    assert.ok(Math.abs(under(nearer) - under(sight)) < 1e-9);
    assert.equal(zoom(sight, { x: 0, y: 0 }, 1000).scale, 2);

    assert.deepEqual(reveal(sight, boxes[0], stage), sight);
    const moved = reveal({ x: 0, y: 0, scale: 1 }, boxes[1], stage);
    assert.equal(moved.x + 1000 + 200, stage.width - 16);
  });
});
