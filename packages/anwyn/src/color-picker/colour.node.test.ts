import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { contrast, gradeOf, inkOn, keepHue, toOklch, toRgb, type Hsva } from "./colour";
import { nameOf } from "./names";
import { parse, write } from "./spelling";

const read = (text: string): Hsva => {
  const found = parse(text);
  assert.ok(found, `${text} can be read`);
  return found;
};
const hex = (text: string): string => write(read(text), "hex");
const name = (text: string): string => nameOf(toOklch(toRgb(read(text))));

describe("reading a colour", () => {
  it("knows every length of hex, with or without its mark", () => {
    assert.equal(hex("#fa3"), "#ffaa33");
    assert.equal(hex("#FA38"), "#ffaa3388");
    assert.equal(hex(" A8452F "), "#a8452f");
    assert.equal(hex("#a8452f80"), "#a8452f80");
  });
  it("knows the old and the new spelling", () => {
    for (const text of [
      "rgb(168, 69, 47)",
      "rgba(168,69,47,1)",
      "RGB(168 69 47)",
      "rgb(65.88% 27.06% 18.43%)",
      "hsl(10.9, 56.3%, 42.2%)",
      "hsl(10.9deg 56.3 42.2 / 100%)",
      "hsl(0.03028turn 56.3% 42.2%)",
      "oklch(51.9% 0.1356 34)",
      "oklch(0.519 33.9% 34deg)",
    ])
      assert.equal(hex(text), "#a8452f", text);
    assert.equal(hex("rgb(168 69 47/50%)"), "#a8452f80");
    assert.equal(hex("hsla(0, 100%, 50%, .25)"), "#ff000040");
    assert.equal(hex("oklch(none none none)"), "#000000");
  });
  it("holds what is out of range, and weakens what a screen can't show", () => {
    assert.equal(hex("rgb(300 -20 0 / 7)"), "#ff0000");
    assert.equal(hex("hsl(-120 100% 50%)"), "#0000ff");
    const strong = toOklch(toRgb(read("oklch(70% 0.4 150)")));
    assert.ok(Math.abs(strong.l - 0.7) < 0.005 && Math.abs(strong.h - 150) < 1);
  });
  it("refuses anything else", () => {
    for (const text of [
      "",
      "#",
      "#12345",
      "red",
      "rgb(1 2)",
      "rgb(1 2 3 4)",
      "rgb(1, 2, x)",
      "hsl(1px 2% 3%)",
      "oklch()",
    ])
      assert.equal(parse(text), null, text);
  });
});

describe("writing a colour", () => {
  it("writes each format in the new spelling", () => {
    const rust = read("#a8452f");
    assert.equal(write(rust, "rgb"), "rgb(168 69 47)");
    assert.equal(write(rust, "hsl"), "hsl(10.9 56.3% 42.2%)");
    assert.equal(write(rust, "oklch"), "oklch(51.9% 0.1356 34)");
    assert.equal(write({ ...rust, a: 0.5 }, "rgb"), "rgb(168 69 47 / 0.5)");
    assert.equal(write(read("#fff"), "oklch"), "oklch(100% 0 0)");
    assert.equal(write(read("#f00"), "oklch"), "oklch(62.8% 0.2577 29.2)");
  });
  it("comes back to the same colour from any of them", () => {
    for (const text of ["#a8452f", "#3f6b4f", "#010203", "#fefdfc", "#00ffff", "#7f7f80", "#6b4a7533"])
      for (const format of ["hex", "rgb", "hsl", "oklch"] as const)
        assert.equal(hex(write(read(text), format)).slice(0, 7), text.slice(0, 7), `${text} as ${format}`);
  });
});

describe("a colour", () => {
  it("keeps its hue through grey and black", () => {
    const moss = read("#3f6b4f");
    assert.equal(keepHue(read("#808080"), moss).h, moss.h);
    assert.deepEqual(keepHue(read("#000"), moss), { ...moss, v: 0 });
    assert.equal(keepHue(read("#f00"), moss).h, 0);
  });
  it("has the contrast WCAG 2 gives it", () => {
    assert.equal(contrast(read("#fff"), read("#000")), 21);
    assert.equal(contrast(read("#777"), read("#fff")).toFixed(2), "4.48");
    assert.equal(contrast(read("#a8452f"), read("#fbfaf6")).toFixed(2), "5.65");
    assert.deepEqual([7, 6.99, 4.5, 4.49, 3, 2.99].map(gradeOf), ["AAA", "AA", "AA", "large", "large", "low"]);
  });
  it("answers for the worst ground when that shows through", () => {
    assert.equal(contrast(read("#0000"), read("#fff")), 1);
    assert.equal(contrast(read("#0000"), read("#000")), 1);
  });
  it("knows which ink can be seen on it", () => {
    assert.deepEqual(
      ["#fff", "#ff0", "#000", "#2c4a6b"].map((text) => inkOn(read(text))),
      ["dark", "dark", "light", "light"],
    );
  });
  it("has a name", () => {
    assert.deepEqual(["#fff", "#000", "#808080", "#f00", "#00f", "#5a3a1e", "#cfe3f5", "#3f6b4f"].map(name), [
      "White",
      "Black",
      "Grey",
      "Bright red",
      "Bright blue",
      "Dark greyish brown",
      "Pale greyish blue",
      "Greyish green",
    ]);
  });
});
