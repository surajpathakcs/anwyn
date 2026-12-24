import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { countMarks, cut, marksOf, pastedMarksOf, sort } from "./sort";

const usual = [",", "Enter"];
const full = (max: number): string => `max ${max}`;

describe("cut", () => {
  it("cuts a pasted list at commas, semicolons, lines and tabs", () => {
    assert.deepEqual(cut("a, b; c\r\nd\te", pastedMarksOf(usual)), ["a", " b", " c", "", "d", "e"]);
    assert.deepEqual(cut("a， b、c", pastedMarksOf(usual)), ["a", " b", "c"]);
  });
  it("only commas while typing, and none if they aren't separators", () => {
    assert.deepEqual(cut("a; b, c", marksOf(usual)), ["a; b", " c"]);
    assert.deepEqual(cut("Reykjavik, Iceland; x\nOslo", pastedMarksOf(["Enter"])), ["Reykjavik, Iceland; x", "Oslo"]);
    assert.equal(countMarks("a,b，c", marksOf(usual)), 2);
  });
  it("keeps what's in quotes together, unless they never close", () => {
    assert.deepEqual(cut('"Reid, Ana" <a@b.c>, x', ","), ['"Reid, Ana" <a@b.c>', " x"]);
    assert.deepEqual(cut('"a, b\n"c', ",\n"), ['"a', " b", '"c']);
    assert.deepEqual(cut('5" pipe, 6" pipe', ","), ['5" pipe', ' 6" pipe']);
  });
});

describe("sort", () => {
  const check = (tag: string): string | { error: string } => (tag.includes("!") ? { error: `no ${tag}` } : tag);

  it("tidies, drops blanks, and keeps what's wrong with the first reason", () => {
    assert.deepEqual(sort([" a  b ", "", "c!", "d", "e!"], { tags: [], check, duplicates: false, full }), {
      added: ["a b", "d"],
      twice: [],
      left: ["c!", "e!"],
      error: "no c!",
    });
  });
  it("finds twins whatever their capitals, also among the new ones", () => {
    const rules = { tags: ["Moss"], full };
    assert.deepEqual(sort(["moss", "fern", "Fern"], { ...rules, duplicates: false }).twice, ["Moss", "fern"]);
    assert.deepEqual(sort(["moss", "fern"], { ...rules, duplicates: true }).added, ["moss", "fern"]);
  });
  it("takes as many as there's room for, and a twin needs none", () => {
    const sorted = sort(["b", "a", "c", "d"], { tags: ["a"], max: 2, duplicates: false, full });
    assert.deepEqual(sorted, { added: ["b"], twice: ["a"], left: ["c", "d"], error: "max 2" });
  });
  it("drops what a check tidies away", () => {
    assert.deepEqual(sort(["#"], { tags: [], check: () => "", duplicates: false, full }).added, []);
  });
});
