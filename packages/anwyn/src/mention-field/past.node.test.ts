import assert from "node:assert/strict";
import { it } from "node:test";
import type { Note } from "./note";
import { pastOf } from "./past";

const ana = { trigger: "@", id: "1", name: "Ana", start: 0, end: 4 };
const note = (text: string, ...names: Note["names"]): Note => ({ text, names });

it("knows the names of a text that comes back, the nearest one if it was there twice", () => {
  const past = pastOf();
  const [first, gone, plain] = [note("@Ana", ana), note(""), note("@Ana")];
  past.add(first, gone);
  past.add(gone, plain);
  assert.ok(past.find("", "back") === gone);
  assert.ok(past.find("@Ana", "back") === first);
  assert.ok(past.find("@Ana", "on") === plain);
  assert.equal(past.find("@Ana", "on"), undefined);
});

it("steps over what the browser took in one go, and forgets what was undone once something else is typed", () => {
  const past = pastOf();
  const texts = ["", "a", "ab", "abc"].map((text) => note(text));
  texts.slice(1).forEach((next, index) => past.add(texts[index], next));
  assert.ok(past.find("", "back") === texts[0]);
  past.add(texts[0], note("x"));
  assert.equal(past.find("abc", "on"), undefined);
  assert.ok(past.find("", "back") === texts[0]);
});
