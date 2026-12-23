import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { find, isTyping, type } from "./typeahead";

const options = ["Armadale", "Barra", "Bàgh a' Chaisteil", "Brodick", "Canna"].map((label) => ({
  value: label,
  label,
  disabled: label === "Barra",
}));

describe("typing to find a row", () => {
  it("cycles through a repeated letter, skipping disabled rows", () => {
    assert.equal(find(options, "b", 0), 2);
    assert.equal(find(options, "bb", 2), 3);
    assert.equal(find(options, "bbb", 3), 2);
  });
  it("stays on the row while the word still fits, whatever its accents", () => {
    assert.equal(find(options, "ba", 2), 2);
    assert.equal(find(options, "BR", 2), 3);
  });
  it("goes round the end, from nowhere, and nowhere", () => {
    assert.equal(find(options, "a", 4), 0);
    assert.equal(find(options, "ar", -1), 0);
    assert.equal(find(options, "z", 0), null);
    assert.equal(find([], "a", -1), null);
  });
  it("remembers for 600ms", () => {
    const first = type({ text: "", time: 0 }, "b", 1000);
    assert.equal(type(first, "r", 1500).text, "br");
    assert.equal(type(first, "r", 1600).text, "r");
    assert.equal(isTyping(first, 1599), true);
    assert.equal(isTyping({ text: "", time: 0 }, 1), false);
  });
});
