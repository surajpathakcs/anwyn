import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LABELS } from "./labels";
import { DAY, stampOf, type Span } from "./stamps";
import { timeWordsOf } from "./time-words";

const words = timeWordsOf("en-GB", LABELS);
const span = (start: string, end: string): Span => ({ start: stampOf(start), end: stampOf(end) });
const days = (from: string, count: number): number[] =>
  Array.from({ length: count }, (_, i) => stampOf(from) / DAY + i);

describe("time words", () => {
  it("puts a dash between two times and two days", () => {
    assert.equal(words.brief(span("2026-12-24T10:00", "2026-12-24T11:30"), false), "10:00–11:30");
    assert.equal(words.stay(span("2026-12-24T15:00", "2026-12-26T11:00"), false), "24 Dec, 15:00 – 26 Dec, 11:00");
  });
  it("cuts the months' names in a title with two of them", () => {
    assert.match(words.title("week", 0, days("2026-12-21", 7)), /^21.27 December 2026$/);
    assert.match(words.title("list", 0, days("2026-12-24", 30)), /^24 Dec 2026.{1,3}22 Jan 2027$/);
  });
});
