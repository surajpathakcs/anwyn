import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  caretOf,
  countBefore,
  digitOf,
  editOf,
  noPast,
  remember,
  travel,
  writer,
  type Past,
  type Written,
} from "./typed-text";

/** "12-34" with its digits as what was typed. */
const written = (text: string): Written => {
  const out = writer();
  for (const char of text) (/\w/.test(char) ? out.type : out.add)(char);
  return out.done();
};
/** `text` with the caret at the bar. */
const edit = (was: string, now: string, erased: "back" | "forward" | null = null): unknown => {
  const caret = now.indexOf("|");
  const { start, end, text } = editOf(written(was), now.replace("|", ""), caret, erased);
  return [start, end, text];
};

describe("editOf", () => {
  it("typing at the end, in the middle and at the start", () => {
    assert.deepEqual(edit("12", "123|"), [2, 2, "3"]);
    assert.deepEqual(edit("12-34", "129|-34"), [2, 2, "9"]);
    assert.deepEqual(edit("12-34", "12-9|34"), [2, 2, "9"]);
    assert.deepEqual(edit("12-34", "9|12-34"), [0, 0, "9"]);
  });
  it("the same digit again goes where the caret was", () => {
    assert.deepEqual(edit("11-1", "111|-1"), [2, 2, "1"]);
    assert.deepEqual(edit("11-1", "11|1-1"), [1, 1, "1"]);
  });
  it("erasing", () => {
    assert.deepEqual(edit("12-34", "12-3|", "back"), [3, 4, ""]);
    assert.deepEqual(edit("12-34", "12-|4", "back"), [2, 3, ""]);
    assert.deepEqual(edit("12-34", "1|-34", "back"), [1, 2, ""]);
    assert.deepEqual(edit("12-34", "|", null), [0, 4, ""]);
  });
  it("erasing what we wrote takes the typed character beyond it", () => {
    assert.deepEqual(edit("12-34", "12|34", "back"), [1, 2, ""]);
    assert.deepEqual(edit("12-34", "12|34", "forward"), [2, 3, ""]);
    assert.deepEqual(edit("12-34", "12|34"), [2, 2, ""]);
    assert.deepEqual(edit("(12", "|12", "back"), [0, 0, ""]);
    assert.deepEqual(edit("(12)", "(12|", "forward"), [2, 2, ""]);
  });
  it("select and type over, cut, and paste with other marks", () => {
    assert.deepEqual(edit("12-34-56", "12-9|56"), [2, 4, "9"]);
    assert.deepEqual(edit("12-34-56", "1|6"), [1, 5, ""]);
    assert.deepEqual(edit("12-34", "12-7 8|34"), [2, 2, "7 8"]);
  });
  it("a value set from outside, wherever the caret is", () => {
    assert.deepEqual(edit("", "12 34|"), [0, 0, "12 34"]);
    assert.deepEqual(edit("12-34", "|99 88"), [0, 4, "99 88"]);
    assert.deepEqual(edit("12-34", "9988|"), [0, 4, "9988"]);
  });
  it("a whole word in the place of a shorter one", () => {
    assert.deepEqual(edit("ab", "abc1|"), [2, 2, "c1"]);
  });
  it("always gives back the characters typed", () => {
    // Every way to put "7" over any part of it, compared with doing the same to the bare digits.
    const was = written("(12) 34-56");
    for (let from = 0; from <= was.text.length; from++) {
      for (let to = from; to <= was.text.length; to++) {
        for (const put of ["7", "", "78"]) {
          if (from === to && put === "") continue;
          const now = was.text.slice(0, from) + put + was.text.slice(to);
          const { start, end, text } = editOf(was, now, from + put.length);
          const got = `${"123456".slice(0, start)}${text}${"123456".slice(end)}`.replace(/\W/g, "");
          assert.equal(got, now.replace(/\W/g, ""), `${from} to ${to} "${put}"`);
        }
      }
    }
  });
});

it("caretOf stands right after a typed character, or before the first", () => {
  const text = written("(12) 34");
  assert.deepEqual(
    [0, 1, 2, 3, 9].map((count) => caretOf(text, count)),
    [1, 2, 3, 6, 7],
  );
  assert.equal(caretOf(written(""), 3), 0);
  assert.equal(countBefore(text, 5), 2);
});

it("digitOf knows every script's digits", () => {
  assert.deepEqual(["7", "٣", "７", "𝟗", "९", "x", "½", "12", ""].map(digitOf), [
    "7",
    "3",
    "7",
    "9",
    "9",
    null,
    null,
    null,
    null,
  ]);
});

describe("remember and travel", () => {
  it("a run is one step, and a new edit forgets what was undone", () => {
    let past: Past<string> = noPast;
    past = remember(past, { state: "", caret: 0 }, "type", 1);
    past = remember(past, { state: "1", caret: 1 }, "type", 2);
    past = remember(past, { state: "12", caret: 2 }, "erase", 1);
    const first = travel(past, { state: "1", caret: 1 }, "back");
    assert.deepEqual(first?.to, { state: "12", caret: 2 });
    const second = travel(first.past, first.to, "back");
    assert.deepEqual(second?.to, { state: "", caret: 0 });
    const again = travel(second.past, second.to, "on");
    assert.equal(again?.to.state, "12");
    assert.equal(travel(noPast, { state: "", caret: 0 }, "back"), null);
    assert.equal(remember(second.past, second.to, null, 1).on.length, 0);
  });
  it("typing somewhere else is another step", () => {
    const one = remember<string>(noPast, { state: "12", caret: 2 }, "type", 3);
    assert.equal(remember(one, { state: "123", caret: 0 }, "type", 1).back.length, 2);
  });
});
