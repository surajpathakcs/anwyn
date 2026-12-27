import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { allAnswers, answerOf, isMissing, pick, pickOwn, readable, write, type Book } from "./answers";
import type { Question } from "./types";

const options = ["a", "b", "c"].map((value) => ({ value, label: value.toUpperCase() }));
const one: Question = { id: "one", title: "One", options, other: true };
const many: Question = { id: "many", title: "Many", options, multiple: true, other: true, optional: true };

describe("answers", () => {
  it("keep one, or many in the order of the options", () => {
    assert.deepEqual(answerOf(pick(pick({}, one, "a"), one, "b"), one), ["b"]);
    const book = pick(pick(pick({}, many, "c"), many, "a"), many, "b");
    assert.deepEqual(answerOf(book, many), ["a", "b", "c"]);
    assert.deepEqual(answerOf(pick(book, many, "c"), many), ["a", "b"]);
  });
  it("take own words, and keep them while another is chosen", () => {
    const written = write(pick({}, one, "a"), one, " by the sea ");
    assert.deepEqual(answerOf(written, one), ["by the sea"]);
    const back = pick(written, one, "a");
    assert.deepEqual(answerOf(back, one), ["a"]);
    assert.deepEqual(answerOf(pickOwn(back, one), one), ["by the sea"]);
    assert.deepEqual(readable(write(pick({}, many, "a"), many, "soup"), many), ["A", "soup"]);
    assert.deepEqual(answerOf(write(pick({}, many, "a"), many, " "), many), ["a"]);
  });
  it("don't count an option that has gone, nor empty words", () => {
    const book: Book = pick({}, one, "a");
    assert.equal(isMissing(book, one), false);
    assert.equal(isMissing(book, { ...one, options: options.slice(1) }), true);
    assert.equal(isMissing(pickOwn(book, one), one), true);
    assert.equal(isMissing({}, many), false);
  });
  it("are all there, also those left empty, whatever the ids", () => {
    assert.deepEqual(allAnswers(pick({}, one, "a"), [one, many]), { one: ["a"], many: [] });
    assert.deepEqual(answerOf({}, { ...one, id: "constructor" }), []);
  });
});
