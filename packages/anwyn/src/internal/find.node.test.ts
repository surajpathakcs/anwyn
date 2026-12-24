import assert from "node:assert/strict";
import { it } from "node:test";
import { find, partsOf } from "./find";

const same = (name: string): string => name;
const names = ["Marek Novák", "Una Fraser", "Mairi Campbell", "Ingrid Solmar"];

it("finds without capitals or accents, the closest first", () => {
  assert.deepEqual(find(names, "novak", same), ["Marek Novák"]);
  assert.deepEqual(find(names, "MA", same), ["Marek Novák", "Mairi Campbell", "Ingrid Solmar"]);
  assert.deepEqual(find(names, "fra", same), ["Una Fraser"]);
  assert.deepEqual(find(names, "camp mai", same), ["Mairi Campbell"]);
  assert.deepEqual(find(names, "zz", same), []);
  assert.deepEqual(find(names, "  ", same), names);
});

it("says which letters were found, as they're written", () => {
  assert.deepEqual(partsOf("Marek Novák", "novak"), [
    { text: "Marek ", found: false },
    { text: "Novák", found: true },
  ]);
  assert.deepEqual(partsOf("Una", ""), [{ text: "Una", found: false }]);
  assert.deepEqual(partsOf("Una", "una"), [{ text: "Una", found: true }]);
  // One letter that is two without its joining, and an accent of its own.
  assert.deepEqual(partsOf("ﬁr", "f"), [
    { text: "ﬁ", found: true },
    { text: "r", found: false },
  ]);
  assert.deepEqual(partsOf("e\u0301a", "e"), [
    { text: "e\u0301", found: true },
    { text: "a", found: false },
  ]);
});
