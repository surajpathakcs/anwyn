// Texts that are very long in one way. A regular expression or a call with too many arguments gives way there first.
import assert from "node:assert/strict";
import { it } from "node:test";
import { allowing } from "./allow";
import { insertBlocks, insertText, slice } from "./edit";
import { EMPTY, PLAIN, block, endOf, type Doc } from "./model";
import { read, readText } from "./read";
import { write } from "./tree";

const all = allowing();

it("a long run of spaces or breaks, or very many lines, take no longer than they are long", () => {
  const start = { from: { block: 0, at: 0 }, to: { block: 0, at: 0 } };
  const spaces = 80_000;
  const cases: [string, () => Doc][] = [
    ["spaces", () => readText(`a${" ".repeat(spaces)}b`)],
    ["spaces that were meant", () => read(`<p>a${"&nbsp;".repeat(spaces)}b</p>`, all)],
    ["breaks", () => insertText(read(`<p>${"a<br>".repeat(12_000)}</p>`, all), start, "x").doc],
    [
      "breaks in code",
      () => insertText([block("code", [{ ...PLAIN, text: "\n".repeat(spaces) + "b" }])], start, "x").doc,
    ],
    ["lines", () => insertBlocks(EMPTY, start, readText("x\n".repeat(150_000))).doc],
    [
      "marks",
      () => [
        block(
          "p",
          Array.from({ length: 200_000 }, (_, i) => ({ ...PLAIN, text: "x", marks: i % 2 ? ["bold"] : [] })),
        ),
      ],
    ],
  ];
  for (const [name, make] of cases) {
    const began = Date.now(); // the other clock stands still beside a page that isn't real
    const text = make();
    const whole = { from: { block: 0, at: 0 }, to: endOf(text) };
    assert.ok(write(slice(text, whole)).length > 0, name);
    // Each took from ten seconds to a minute, or was an error.
    assert.ok(Date.now() - began < 10_000, `${name}: ${Date.now() - began} ms`);
  }
});
