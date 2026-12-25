import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { clockOf } from "./clock";
import { minutesOf, nearest, parseTime, timeOf, timesOf, within } from "./time";

const any = (): boolean => true;
const read = (text: string, locale = "en-GB"): string | null => {
  const at = parseTime(text, clockOf(locale, undefined).marks, any);
  return at === null ? null : timeOf(at);
};

describe("times", () => {
  it("reads a time typed any way", () => {
    const cases: [string, string | null][] = [
      ["2.30pm", "14:30"],
      ["2:30 P.M.", "14:30"],
      ["1430", "14:30"],
      ["930", "09:30"],
      ["9", "09:00"],
      ["9a", "09:00"],
      ["12am", "00:00"],
      ["12pm", "12:00"],
      [" noon ", "12:00"],
      ["midnight", "00:00"],
      ["14h30", "14:30"],
      ["14h", "14:00"],
      ["１４：３０", "14:30"],
      ["24:00", null],
      ["13pm", null],
      ["9:75", null],
      ["soon", null],
      ["", null],
    ];
    for (const [text, time] of cases) assert.equal(read(text), time, text);
  });

  it("reads back whatever it writes, in any locale", () => {
    for (const locale of ["en-US", "en-GB", "ja-JP", "ko-KR", "zh-TW", "ar-EG", "hi-IN", "fr-CA", "bg-BG", "fi-FI"]) {
      for (const hour12 of [true, false, undefined]) {
        const clock = clockOf(locale, hour12);
        for (const at of [0, 5, 540, 720, 870, 1435]) {
          assert.equal(
            parseTime(clock.write(at), clock.marks, any),
            at,
            `${locale} ${String(hour12)} ${clock.write(at)}`,
          );
        }
      }
    }
  });

  it("takes the other half of the day only when that is the one that fits", () => {
    const marks = clockOf("en-GB", undefined).marks;
    const afternoon = (at: number): boolean => within(at, 720, 1200);
    assert.equal(parseTime("3", marks, afternoon), 900);
    assert.equal(parseTime("03", marks, afternoon), 180);
    assert.equal(parseTime("11", marks, afternoon), 660);
  });

  it("offers the times from min, past midnight if it has to", () => {
    assert.equal(timesOf(5, null, null).length, 288);
    assert.deepEqual(timesOf(30, 555, 640).map(timeOf), ["09:15", "09:45", "10:15"]);
    assert.deepEqual(timesOf(60, 1380, 60).map(timeOf), ["23:00", "00:00", "01:00"]);
    assert.equal(timesOf(0, null, null).length, 288);
    assert.equal(nearest([0, 600, 1200], 1430), 0);
    assert.equal(minutesOf("24:00"), null);
    assert.equal(minutesOf("08:30:00"), 510);
  });
});
