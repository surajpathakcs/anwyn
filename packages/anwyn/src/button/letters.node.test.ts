import assert from "node:assert/strict";
import { it } from "node:test";
import { toLetters } from "./letters";

it("toLetters: letters for Latin text, one piece for scripts that join up", () => {
  assert.deepEqual(toLetters("Go é!"), ["G", "o", " ", "é", "!"]);
  assert.deepEqual(toLetters("नमस्ते"), ["नमस्ते"]);
  assert.deepEqual(toLetters("مرحبا"), ["مرحبا"]);
});
