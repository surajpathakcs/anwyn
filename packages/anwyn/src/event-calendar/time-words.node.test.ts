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
    assert.equal(words.title("list", 0, days("2026-12-24", 30)), "24 Dec 2026 – 22 Jan 2027");
  });

  it("writes a stretch the same whether the platform puts spaces around the dash or not", () => {
    const week = days("2026-12-21", 7);
    const own = Object.getOwnPropertyDescriptor(Intl.DateTimeFormat.prototype, "formatRange") ?? {};
    const say = (text: string): string => {
      Object.defineProperty(Intl.DateTimeFormat.prototype, "formatRange", { ...own, value: () => text });
      try {
        return words.title("week", 0, week);
      } finally {
        Object.defineProperty(Intl.DateTimeFormat.prototype, "formatRange", own);
      }
    };
    for (const dash of ["–", " – ", "\u2009–\u2009"]) {
      assert.equal(say(`21${dash}27 December 2026`), "21–27 December 2026");
      assert.equal(say(`24 Dec${dash}2 Jan`), "24 Dec – 2 Jan");
    }
    assert.equal(words.title("week", 0, week), "21–27 December 2026");
  });
});
