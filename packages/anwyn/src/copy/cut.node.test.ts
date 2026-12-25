import assert from "node:assert/strict";
import { it } from "node:test";
import { cut } from "./cut";

it("keeps the end, and leaves short values and whole characters alone", () => {
  assert.deepEqual(cut("WIFI-2027"), ["WIFI-2027", ""]);
  assert.deepEqual(cut("https://house.example/k/9f3a"), ["https://house.exampl", "e/k/9f3a"]);
  assert.equal(cut("🏠".repeat(20)).join(""), "🏠".repeat(20));
  assert.equal(Array.from(cut("🏠".repeat(20))[1]).length, 8);
});

it("never parts a family or a flag", () => {
  const family = "\u{1F468}\u200D\u{1F469}\u200D\u{1F467}";
  assert.deepEqual(cut(family.repeat(20)), [family.repeat(12), family.repeat(8)]);
  assert.equal(cut("\u{1F1F3}\u{1F1F5}".repeat(20))[1], "\u{1F1F3}\u{1F1F5}".repeat(8));
});
