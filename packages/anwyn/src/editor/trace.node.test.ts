import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { textOf, type Doc, type Point } from "./model";
import { readText } from "./read";
import { trace, traceSpan } from "./trace";

/** "|" is the place. */
function read(text: string): { doc: Doc; at: Point } {
  const lines = text.split("\n");
  const block = lines.findIndex((line) => line.includes("|"));
  return { doc: readText(text.replace("|", "") + "\n"), at: { block, at: lines.at(block)?.indexOf("|") ?? 0 } };
}

describe("a place in a text that has changed", () => {
  const cases: [string, string, string][] = [
    ["a paragraph above", "HelloX| world", "Intro\nHelloX| world"],
    ["one taken from above", "Intro\nab|c", "ab|c"],
    ["a word before it made another", "Hi bad|", "Hi good|"],
    ["a word after it made another", "Hi| bad", "Hi| good"],
    ["changes on both sides of its line", "one\nHi| there\ntwo", "ONE\nnew\nHi| there\nTWO"],
    ["changes above and in its own line", "Hello there| all", "Intro\nHello there| you"],
    ["put in just there", "ab|cd", "ab|xcd"],
    ["all of it gone", "ab|cd", "|"],
    ["at the end of a line that's cut", "a\nbcd|\ne", "a\nb|\ne"],
  ];
  for (const [name, was, now] of cases) {
    it(name, () => {
      const [from, to] = [read(was), read(now)];
      assert.deepEqual(trace(from.doc, to.doc, from.at), to.at);
    });
  }

  it("words keep to themselves when something is written beside them", () => {
    const was = readText("go to rooms now");
    const span = { from: { block: 0, at: 6 }, to: { block: 0, at: 11 } };
    // The caret tells which of two like letters is new.
    for (const [text, caret, line] of [
      ["ZZ go to rooms now", 3, 0],
      ["go to rrooms now", 7, 0],
      ["go to roomss now", 12, 0],
      ["go to \nrooms now", 0, 1],
    ] as const) {
      const now = readText(text);
      const { from, to } = traceSpan(span, was, now, { block: line, at: caret });
      assert.equal(textOf(now[from.block]).slice(from.at, to.at), "rooms", text);
    }
  });
});
