import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { textOf } from "./split";
import { graphemes, tokens, type Token } from "./words";

const cut = (text: string, by: "line" | "word" | "letter" = "word"): Token[] => tokens(text, by, { joined: false });
const whole = (found: Token[]): string => found.map((t) => ("space" in t ? t.space : t.word)).join("");
const words = (found: Token[]): string[] => found.flatMap((t) => ("space" in t ? [] : [t.word]));
const parts = (found: Token[]): string[] => found.flatMap((t) => ("space" in t ? [] : t.parts));

describe("splitting", () => {
  it("loses nothing and keeps no-break spaces inside", () => {
    const text = "  A\u00a0house on\nSkye ";
    assert.equal(whole(cut(text)), text);
    assert.deepEqual(words(cut(text)), ["A\u00a0house", "on", "Skye"]);
  });
  it("cuts letters as graphemes", () => {
    assert.deepEqual(graphemes("e\u0301👨‍👩‍👧x"), ["e\u0301", "👨‍👩‍👧", "x"]);
    assert.deepEqual(parts(cut("cafe\u0301 ok", "letter")), ["c", "a", "f", "e\u0301", "o", "k"]);
  });
  it("keeps joined scripts as words", () => {
    assert.deepEqual(parts(cut("بيت الضيافة", "letter")), ["بيت", "الضيافة"]);
    const thai = "บ้านพักริมทะเล";
    const found = parts(cut(thai, "letter"));
    assert.ok(found.length > 1);
    assert.equal(found.join(""), thai);
    assert.ok(found.every((p) => !/^\p{M}/u.test(p)));
  });
  it("never starts a Chinese piece with a full stop", () => {
    const found = words(cut("海边的房子。", "line"));
    assert.equal(found.join(""), "海边的房子。");
    assert.equal(found.at(-1), "子。");
  });
  it("may break after a hyphen", () => {
    assert.deepEqual(words(cut("well-known")), ["well-", "known"]);
  });
  it("glues what follows without a space, across strings", () => {
    const cursor = { joined: false };
    tokens("Skye", "word", cursor);
    const [stop] = tokens(".", "word", cursor);
    assert.ok("glued" in stop && stop.glued);
  });
  it("reads the text of nested elements", () => {
    const tree = ["A ", createElement("em", { key: 1 }, "small ", createElement("a", null, "house")), "."];
    assert.equal(textOf(tree), "A small house.");
  });
});
