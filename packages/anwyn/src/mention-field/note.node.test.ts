import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { apply, editOf, mention, nameBeside, read, touched, write, type Note } from "./note";

const T = ["@", "#"];
const ana = { trigger: "@", name: "Ana Reid", id: "7" };
const ask: Note = { text: "Ask @Ana Reid now", names: [{ ...ana, start: 4, end: 13 }] };

describe("reading and writing", () => {
  it("goes both ways", () => {
    assert.deepEqual(read("Ask @[Ana Reid](7) now", T), ask);
    assert.equal(write(ask, T), "Ask @[Ana Reid](7) now");
    assert.deepEqual(
      read("#[Loft](l)@[A](1)", T).names.map(({ start, end }) => [start, end]),
      [
        [0, 5],
        [5, 7],
      ],
    );
  });
  it("whatever is in the name, the id and the words", () => {
    for (const text of ["@[x](1)", "a \\ b", "@\\[x](1)", "\\@[", "#[[", "@@[x](y)", "a\n@"]) {
      const note: Note = { text, names: [] };
      assert.deepEqual(read(write(note, T), T), note, text);
    }
    const odd = { trigger: "@", name: "A] (b) \\", id: "x)](\\" };
    const note = { text: `@[ @${odd.name}!`, names: [{ ...odd, start: 3, end: 12 }] };
    assert.deepEqual(read(write(note, T), T), note);
  });
  it("other triggers are plain words", () => {
    assert.deepEqual(read("+[A](1)", T), { text: "+[A](1)", names: [] });
    assert.deepEqual(read("@[A](1)", []), { text: "@[A](1)", names: [] });
  });
});

describe("edits", () => {
  const after = (now: string, caret: number): Note => apply(ask, editOf(ask.text, now, caret));

  it("finds what was typed, also among the same letters", () => {
    assert.deepEqual(editOf("aa", "aaa", 1), { start: 0, end: 0, text: "a" });
    assert.deepEqual(editOf("aa", "aaa", 3), { start: 2, end: 2, text: "a" });
    assert.deepEqual(editOf("one two", "one", 3), { start: 3, end: 7, text: "" });
    assert.deepEqual(editOf("teh cat", "the cat", 7), { start: 1, end: 3, text: "he" });
  });
  it("names move along with what's typed before them", () => {
    assert.deepEqual(after("Please ask @Ana Reid now", 10).names[0], { ...ana, start: 11, end: 20 });
    assert.equal(after("Ask @Ana Reid's now", 15).names.length, 1);
    assert.equal(after("Ask x@Ana Reid now", 5).names[0].start, 5);
  });
  it("one that's changed is plain words", () => {
    assert.equal(after("Ask @Anna Reid now", 8).names.length, 0);
    assert.equal(after("Ask @Ana Rei now", 12).names.length, 0);
    assert.equal(after("Ask Ana Reid now", 4).names.length, 0);
    assert.equal(after("Ask now", 4).names.length, 0);
    assert.equal(touched(ask.names, { start: 13, end: 14, text: "" }).length, 0);
  });
  it("a name is only put where its words are", () => {
    const plain = { ...ask, names: [] };
    assert.deepEqual(mention(plain, ask.names[0]), ask);
    assert.equal(mention(plain, { ...ana, start: 3, end: 12 }).names.length, 0);
  });
  it("an erasing key goes into the name beside it, or the one it's in", () => {
    const at = (caret: number, way: "back" | "on"): string | undefined => nameBeside(ask.names, caret, way)?.name;
    assert.equal(at(13, "back"), "Ana Reid");
    assert.equal(at(8, "back"), "Ana Reid");
    assert.equal(at(4, "back"), undefined);
    assert.equal(at(4, "on"), "Ana Reid");
    assert.equal(at(13, "on"), undefined);
  });
});

it("a name with letters typed straight after it is another word, unless that's how its script goes", () => {
  const ana = read("Hi @[Ana](1) x", ["@"]);
  const after = (text: string, end = 7) => apply(ana, { start: 7, end, text }).names.length;
  assert.equal(after("bel"), 0);
  assert.equal(after("2"), 0);
  // Joined by taking out the space.
  assert.equal(after("", 8), 0);
  for (const text of [" b", "'s", ",", "さん", "ครับ"]) assert.equal(after(text), 1, text);
});
