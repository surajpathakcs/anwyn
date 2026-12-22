import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { digitsOf, placesOf, turnTo, withLeaving } from "./places";

const written = (value: number, options?: Intl.NumberFormatOptions, locale = "en-US"): string => {
  const format = new Intl.NumberFormat(locale, options);
  return placesOf(format, digitsOf(format), value)
    .map((place) => `${place.key}=${place.kind === "digit" ? place.digit : place.text}`)
    .join(" ");
};

describe("a number's places", () => {
  it("keeps the ones the ones", () => {
    assert.equal(written(99), "w1=9 w0=9");
    assert.equal(written(100), "w2=1 w1=0 w0=0");
    assert.equal(written(1204), "w3=1 g3=, w2=2 w1=0 w0=4");
  });
  it("handles money, decimals and signs", () => {
    assert.equal(
      written(-3.5, { style: "currency", currency: "USD" }),
      "minusSign0=- currency1=$ w0=3 decimal2=. d0=5 d1=0",
    );
  });
  it("reads other languages' digits", () => {
    assert.equal(written(27, { numberingSystem: "deva" }, "ne-NP"), "w1=2 w0=7");
  });
  it("turns the way the number went", () => {
    assert.equal(turnTo(9, 0, true), 10);
    assert.equal(turnTo(10, 9, false), 9);
    assert.equal(turnTo(0, 9, false), -1);
    assert.equal(turnTo(-1, 2, true), 2);
    assert.equal(turnTo(14, 4, true), 14);
  });
  it("leaves going places where they were", () => {
    const keys = (list: string[]) => list.map((key) => ({ key }));
    const merged = withLeaving(keys(["$", "w2", "w1", "w0"]), keys(["$", "w1", "w0"]));
    assert.deepEqual(
      merged.map(({ key, leaving }) => key + (leaving ? "-" : "")),
      ["$", "w2-", "w1", "w0"],
    );
    assert.equal(withLeaving(keys(["a", "b"]), keys(["a"]))[1]?.key, "b");
  });
});
