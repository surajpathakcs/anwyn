import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mulberry32 } from "../internal/math";
import { isSpace, tokens } from "./words";

describe("tokens", () => {
  it("alternates words and whitespace", () => {
    assert.deepEqual(tokens("a  b\nc"), ["a", "  ", "b", "\n", "c"]);
  });
  it("keeps a leading space", () => {
    assert.deepEqual(tokens(" lead"), [" ", "lead"]);
    assert.ok(isSpace(" "));
    assert.ok(!isSpace("a"));
  });
  it("loses nothing on random strings", () => {
    const rand = mulberry32(7);
    const alphabet = ["a", "b", " ", "\n", "\t", "é", "-"];
    for (let k = 0; k < 20; k++) {
      let s = "";
      const len = Math.floor(rand() * 30);
      for (let i = 0; i < len; i++) s += alphabet[Math.floor(rand() * alphabet.length)];
      assert.equal(tokens(s).join(""), s);
    }
  });
});
