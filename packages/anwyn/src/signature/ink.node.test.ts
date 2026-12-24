import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BLANK, canUndo, clear, draw, undo } from "./content";
import { inkDrawing, strokeOf, typedDrawing } from "./drawing";
import { createPen, outline, thin } from "./ink";

const stroke = (speed: number): ReturnType<typeof createPen> => {
  const pen = createPen(1, 1.5);
  for (let i = 0; i < 40; i++) pen.add({ x: i * 4, y: 50, t: (i * 4) / speed, pressure: 0 });
  return pen;
};

describe("the pen", () => {
  it("is thin when quick, full when slow, and never jumps", () => {
    const quick = stroke(3).finish();
    const slow = stroke(0.05).finish();
    assert.ok((quick.at(-1)?.r ?? 0) < 0.9);
    assert.ok((slow.at(-1)?.r ?? 0) > 2.7);
    for (let i = 1; i < quick.length; i++) assert.ok(Math.abs(quick[i].r - quick[i - 1].r) < 0.7);
  });

  it("takes a real pen's pressure, drops near points and reaches the end", () => {
    const pen = createPen(1, 1.5);
    pen.add({ x: 0, y: 0, t: 0, pressure: 1 });
    pen.add({ x: 1, y: 0, t: 8, pressure: 1 });
    assert.equal(pen.nibs.length, 1);
    pen.add({ x: 10, y: 0, t: 16, pressure: 1 });
    assert.ok(pen.nibs[1].r > pen.nibs[0].r);
    assert.equal(pen.finish().at(-1)?.x, 10);
  });

  it("makes a dot of a tap", () => {
    const pen = createPen(1, 1.5);
    pen.add({ x: 20, y: 20, t: 0, pressure: 0 });
    const d = outline(pen.finish());
    assert.equal(d, "M17.7 20a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0-4.6 0Z");
  });

  it("writes one closed path, with curves and round ends", () => {
    const d = outline([
      { x: 0, y: 0, r: 1 },
      { x: 10, y: 0, r: 1 },
      { x: 20, y: 0, r: 1 },
    ]);
    assert.equal(d, "M0 1q10 0 15 0l5 0a1 1 0 0 0 0-2q-10 0-15 0l-5 0a1 1 0 0 0 0 2Z");
    assert.equal(thin(stroke(1).nibs.slice(-10), 0.35).length, 2);
  });

  it("keeps twenty busy strokes under 30 KB", () => {
    const strokes = Array.from({ length: 20 }, (_, n) => {
      const pen = createPen(1, 1.5);
      for (let i = 0; i < 160; i++) {
        const a = i / 14;
        pen.add({ x: 40 + i * 2 + 18 * Math.cos(a), y: 100 + n + 30 * Math.sin(a), t: i * 8, pressure: 0 });
      }
      return strokeOf(pen.finish());
    });
    const svg = inkDrawing(strokes)?.svg ?? "";
    assert.ok(svg.length < 30_000, String(svg.length));
    assert.doesNotMatch(svg, /\bid=|NaN|Infinity/);
  });
});

describe("the drawing", () => {
  it("is cropped to the ink with a little room", () => {
    const drawing = inkDrawing([strokeOf([{ x: 100, y: 60, r: 2 }])]);
    assert.match(drawing?.svg ?? "", /viewBox="90 50 20 20" fill="currentColor"/);
    assert.equal(inkDrawing([]), null);
  });

  it("escapes a typed name and its face", () => {
    const svg = typedDrawing('<b>&"\u0001', '"Hand", cursive', 100)?.svg ?? "";
    assert.match(svg, /font-family="&#34;Hand&#34;, cursive">&#60;b&#62;&#38;&#34;<\/text>/);
    assert.equal(typedDrawing("  ", "cursive", 0), null);
  });

  it("undo takes back a stroke, and brings a cleared signature back", () => {
    const one = strokeOf([{ x: 1, y: 1, r: 1 }]);
    const two = draw(draw(BLANK, one), one);
    assert.equal(undo(two).strokes.length, 1);
    const none = clear(two);
    assert.equal(none.strokes.length, 0);
    assert.ok(canUndo(none));
    assert.equal(undo(none).strokes.length, 2);
    assert.equal(canUndo(BLANK), false);
  });
});
