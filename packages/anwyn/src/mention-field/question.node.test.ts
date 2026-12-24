import assert from "node:assert/strict";
import { it } from "node:test";
import { questionAt, type Question } from "./question";

/** The caret is the bar. */
const ask = (marked: string, names = [] as [number, number][]): Question | null => {
  const caret = marked.indexOf("|");
  const placed = names.map(([start, end]) => ({ trigger: "@", id: "", name: "", start, end }));
  return questionAt({ text: marked.replace("|", ""), names: placed }, caret, ["@", "#", "@@"]);
};

it("asks after a trigger at the start of a word", () => {
  assert.deepEqual(ask("@|"), { trigger: "@", query: "", start: 0 });
  assert.deepEqual(ask("Ask @an| now"), { trigger: "@", query: "an", start: 4 });
  assert.deepEqual(ask("(#lo|"), { trigger: "#", query: "lo", start: 1 });
  assert.deepEqual(ask("a\n@Ana Re|"), { trigger: "@", query: "Ana Re", start: 2 });
  assert.deepEqual(ask("@@te|"), { trigger: "@@", query: "te", start: 0 });
});

it("asks straight after a letter of a script without spaces", () => {
  for (const before of ["田中", "です", "カー", "안녕", "ขอบคุณ", "𠮷", "。"]) assert.ok(ask(`${before}@a|`), before);
  for (const before of ["й", "é", "5", "_", "ب"]) assert.equal(ask(`${before}@a|`), null, before);
});

it("and nowhere else", () => {
  for (const text of ["ana@example.com|", "|@an", "@ home|", "@an\n|", "no|", `@${"a".repeat(50)}|`, "5#|"]) {
    assert.equal(ask(text), null, text);
  }
  assert.equal(ask("@Ana Reid is|", [[0, 9]]), null);
  assert.equal(ask("@Ana|", [[0, 9]]), null);
});
