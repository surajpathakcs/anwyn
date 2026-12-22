import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mulberry32 } from "../internal/math";
import {
  DIM,
  findGaps,
  format,
  noteText,
  overlaps,
  plan,
  shorthand,
  trackCount,
  type Box,
  type Flips,
  type Measured,
  type Plan,
  type PlanOptions,
} from "./plan";

const NO_FLIPS: Flips = { widthBelow: false, heightLeft: false, noteAbove: false };
const OPTIONS: PlanOptions = { unit: "px", fontSize: 10, note: true, name: "div" };

const fixture = (): Measured => ({
  kind: "box",
  contents: false,
  tag: "div",
  w: 320,
  h: 96,
  sizeW: 320,
  sizeH: 96,
  scaleX: 1,
  scaleY: 1,
  padding: { top: 24, right: 32, bottom: 24, left: 32 },
  border: { top: 0, right: 0, bottom: 0, left: 0 },
  layout: "flex row",
  rowGap: 16,
  columnGap: 16,
  lines: 1,
  parts: [
    { x: 32, y: 24, w: 64, h: 48 },
    { x: 112, y: 24, w: 64, h: 48 },
    { x: 192, y: 24, w: 64, h: 48 },
  ],
  moreParts: 0,
  marked: [{ box: { x: 192, y: 24, w: 64, h: 48 }, name: "third", w: 64, h: 48 }],
  rootPx: 16,
});

const labelBox = (l: Plan["labels"][number]): Box => {
  const w = l.rotate ? l.ch : l.cw;
  const h = l.rotate ? l.cw : l.ch;
  return { x: l.x - w / 2, y: l.y - h / 2, w, h };
};
const assertNoOverlaps = (p: Plan): void => {
  for (let i = 0; i < p.labels.length; i++) {
    for (let j = i + 1; j < p.labels.length; j++) {
      assert.equal(
        overlaps(labelBox(p.labels[i]), labelBox(p.labels[j]), 0),
        false,
        `${p.labels[i].key} overlaps ${p.labels[j].key}`,
      );
    }
  }
};
const label = (p: Plan, key: string) => {
  const l = p.labels.find((x) => x.key === key);
  assert.ok(l, `label ${key}`);
  return l;
};

describe("format", () => {
  it("rounds px to one decimal and rem to three", () => {
    assert.equal(format(320, "px", 16), "320");
    assert.equal(format(320.46, "px", 16), "320.5");
    assert.equal(format(-0.04, "px", 16), "0");
    assert.equal(format(24, "rem", 16), "1.5");
    assert.equal(format(10, "rem", 16), "0.625");
    assert.equal(format(320, "rem", 20), "16");
  });
});

describe("shorthand", () => {
  it("collapses equal sides", () => {
    assert.equal(shorthand("24", "24", "24", "24"), "24");
    assert.equal(shorthand("24", "32", "24", "32"), "24 32");
    assert.equal(shorthand("24", "32", "16", "32"), "24 32 16");
    assert.equal(shorthand("1", "2", "3", "4"), "1 2 3 4");
  });
});

describe("trackCount", () => {
  it("counts tracks and ignores line names", () => {
    assert.equal(trackCount("120px 120px 120px"), 3);
    assert.equal(trackCount("none"), 0);
    assert.equal(trackCount(""), 0);
    assert.equal(trackCount("[a] 100px [b] 200px [c]"), 2);
  });
});

describe("findGaps", () => {
  it("finds the gaps in a row", () => {
    const parts = [32, 112, 192].map((x) => ({ x, y: 24, w: 64, h: 48 }));
    const gaps = findGaps(parts, 1, 1);
    assert.equal(gaps.length, 2);
    assert.deepEqual(
      gaps.map((g) => [g.axis, g.x, g.w, g.h, g.value]),
      [
        ["x", 96, 16, 48, 16],
        ["x", 176, 16, 48, 16],
      ],
    );
  });

  it("finds both axes in a grid", () => {
    const parts = [0, 1, 2, 3].map((k) => ({ x: (k % 2) * 96, y: Math.floor(k / 2) * 48, w: 80, h: 40 }));
    const gaps = findGaps(parts, 1, 1);
    assert.deepEqual(
      gaps.filter((g) => g.axis === "x").map((g) => g.value),
      [16, 16],
    );
    assert.deepEqual(
      gaps.filter((g) => g.axis === "y").map((g) => g.value),
      [8, 8],
    );
  });

  it("leaves out touching boxes and single boxes", () => {
    assert.equal(
      findGaps(
        [
          { x: 0, y: 0, w: 10, h: 10 },
          { x: 10, y: 0, w: 10, h: 10 },
        ],
        1,
        1,
      ).length,
      0,
    );
    assert.equal(findGaps([{ x: 0, y: 0, w: 10, h: 10 }], 1, 1).length, 0);
  });

  it("reports layout px when scaled", () => {
    const gaps = findGaps(
      [
        { x: 0, y: 0, w: 128, h: 96 },
        { x: 160, y: 0, w: 128, h: 96 },
      ],
      2,
      2,
    );
    assert.equal(gaps[0].value, 16);
  });
});

describe("overlaps", () => {
  it("uses a pad", () => {
    const a = { x: 0, y: 0, w: 10, h: 10 };
    assert.equal(overlaps(a, { x: 10, y: 0, w: 10, h: 10 }), true);
    assert.equal(overlaps(a, { x: 13, y: 0, w: 10, h: 10 }), false);
  });
});

describe("noteText", () => {
  it("writes the note", () => {
    const m = fixture();
    assert.equal(noteText(m, "div", "px"), "div · 320 × 96 · p 24 32 · flex row · gap 16 · px");
    assert.equal(noteText(m, "div", "rem"), "div · 20 × 6 · p 1.5 2 · flex row · gap 1 · rem");
  });
  it("says inline and how many lines", () => {
    const m: Measured = {
      ...fixture(),
      kind: "inline",
      lines: 2,
      padding: { top: 0, right: 0, bottom: 0, left: 0 },
      layout: "",
      rowGap: 0,
      columnGap: 0,
    };
    assert.ok(noteText(m, "span", "px").includes("inline, 2 lines"));
  });
  it("counts the parts left out", () => {
    assert.ok(noteText({ ...fixture(), moreParts: 3 }, "div", "px").includes("+3 more"));
  });
  it("writes two gaps when they differ", () => {
    assert.ok(noteText({ ...fixture(), rowGap: 8 }, "div", "px").includes("gap 8 16"));
  });
});

describe("plan", () => {
  it("draws the fixture", () => {
    const p = plan(fixture(), OPTIONS, NO_FLIPS);
    assert.deepEqual(
      p.shapes.map((s) => s.key),
      [
        "pad-fill",
        "pad-edge",
        "part-0",
        "part-1",
        "part-2",
        "gap-0",
        "gap-1",
        "marked-0",
        "box",
        "dim-w",
        "dim-h",
        "handle-0",
        "handle-1",
        "handle-2",
        "handle-3",
      ],
    );
    assert.equal(p.shapes.find((s) => s.key === "box")?.d, "M0.5 0.5H319.5V95.5H0.5Z");
    assert.deepEqual(
      p.labels.map((l) => l.text),
      ["320", "96", "div · 320 × 96 · p 24 32 · flex row · gap 16 · px", "24", "32", "24", "32", "16", "third 64 × 48"],
    );
    const w = label(p, "w");
    assert.deepEqual([w.x, w.y], [160, -13.5]);
    const h = label(p, "h");
    assert.deepEqual([h.x, h.y, h.rotate], [334.5, 48, true]);
    assert.equal(label(p, "note").y, 112);
    assertNoOverlaps(p);
  });

  it("flips the width below, the height left and the note above", () => {
    const below = plan(fixture(), OPTIONS, { ...NO_FLIPS, widthBelow: true });
    assert.equal(label(below, "w").y, 110.5);
    assert.equal(label(below, "note").y, 126);
    assert.equal(label(plan(fixture(), OPTIONS, { ...NO_FLIPS, heightLeft: true }), "h").x, -13.5);
    assert.equal(label(plan(fixture(), OPTIONS, { ...NO_FLIPS, noteAbove: true }), "note").y, -30);
    assertNoOverlaps(below);
  });

  it("keeps a tiny element's numbers outside the lines", () => {
    const m: Measured = {
      ...fixture(),
      w: 10,
      h: 10,
      sizeW: 10,
      sizeH: 10,
      padding: { top: 0, right: 0, bottom: 0, left: 0 },
      layout: "",
      rowGap: 0,
      columnGap: 0,
      parts: [],
      marked: [],
    };
    const p = plan(m, OPTIONS, NO_FLIPS);
    assert.equal(
      p.shapes.some((s) => s.kind === "handle"),
      false,
    );
    assert.ok(label(p, "w").x > 10);
    const h = label(p, "h");
    assert.equal(h.rotate, false);
    assert.ok(h.x > 10 + DIM);
    assertNoOverlaps(p);
  });

  it("draws nothing for an element without a box", () => {
    const p = plan({ ...fixture(), kind: "none" }, OPTIONS, NO_FLIPS);
    assert.deepEqual(p, { w: 0, h: 0, shapes: [], labels: [] });
  });

  it("leaves out the note when asked, and cuts a long one", () => {
    assert.equal(
      plan(fixture(), { ...OPTIONS, note: false }, NO_FLIPS).labels.some((l) => l.key === "note"),
      false,
    );
    const long = plan(fixture(), { ...OPTIONS, name: "a".repeat(120) }, NO_FLIPS);
    assert.ok(label(long, "note").text.endsWith("…"));
  });

  it("is deterministic", () => {
    assert.equal(
      JSON.stringify(plan(fixture(), OPTIONS, NO_FLIPS)),
      JSON.stringify(plan(fixture(), OPTIONS, NO_FLIPS)),
    );
  });

  it("handles 200 random layouts: no overlapping labels, clean paths", () => {
    const rnd = mulberry32(1);
    const between = (lo: number, hi: number): number => Math.round(lo + rnd() * (hi - lo));
    for (let n = 0; n < 200; n++) {
      const w = between(40, 600);
      const h = between(30, 400);
      const pad = { top: between(0, 40), right: between(0, 40), bottom: between(0, 40), left: between(0, 40) };
      const parts: Box[] = [];
      const count = between(0, 12);
      const cw = between(8, 80);
      const ch = between(8, 60);
      const gap = between(0, 24);
      let x = pad.left;
      let y = pad.top;
      for (let k = 0; k < count; k++) {
        if (x + cw > w - pad.right && x > pad.left) {
          x = pad.left;
          y += ch + gap;
        }
        parts.push({ x, y, w: cw, h: ch });
        x += cw + gap;
      }
      const marked = count && rnd() < 0.5 ? [{ box: parts[0], name: "m", w: parts[0].w, h: parts[0].h }] : [];
      const m: Measured = {
        ...fixture(),
        w,
        h,
        sizeW: w,
        sizeH: h,
        padding: pad,
        rowGap: gap,
        columnGap: gap,
        parts,
        marked,
      };
      const flips: Flips = { widthBelow: rnd() < 0.5, heightLeft: rnd() < 0.5, noteAbove: rnd() < 0.5 };
      const p = plan(m, OPTIONS, flips);
      assertNoOverlaps(p);
      for (const s of p.shapes) {
        assert.notEqual(s.d, "");
        assert.ok(!s.d.includes("NaN"), s.key);
      }
    }
  });
});
