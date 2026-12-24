import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  byDays,
  carried,
  columnAt,
  drawn,
  drawnDays,
  lengthened,
  pressed,
  seenOn,
  stepped,
  stretched,
  stretchedDays,
} from "./move";
import { DAY, dayOf, minuteOf, stampOf, writeStamp, type Span } from "./stamps";

const rules = { step: 15, hours: [0, 24] as const };
const span = (start: string, end: string): Span => ({ start: stampOf(start), end: stampOf(end) });
const write = ({ start, end }: Span): string[] => [writeStamp(start, false), writeStamp(end, false)];
const nine = span("2026-12-24T09:00", "2026-12-24T10:00");
const day = stampOf("2026-12-24") / DAY;
const at = (stamp: number): [number, number] => [dayOf(stamp), minuteOf(stamp)];

describe("move", () => {
  it("finds the column under the pointer, and the nearest outside", () => {
    assert.equal(columnAt(250, 100, 700, 7, false), 1);
    assert.equal(columnAt(250, 100, 700, 7, true), 5);
    assert.equal(columnAt(-50, 100, 700, 7, false), 0);
    assert.equal(columnAt(5000, 100, 700, 7, false), 6);
  });
  it("lands on a step, in another day", () => {
    assert.deepEqual(write(carried(nine, day + 1, 588, rules)), ["2026-12-25T09:45", "2026-12-25T10:45"]);
  });
  it("goes back to an odd time when that's nearest", () => {
    const odd = span("2026-12-24T09:10", "2026-12-24T09:40");
    assert.deepEqual(carried(odd, day, 553, rules), odd);
    assert.deepEqual(write(carried(odd, day, 560, rules)), ["2026-12-24T09:15", "2026-12-24T09:45"]);
  });
  it("runs past midnight, but begins within the day", () => {
    assert.deepEqual(write(carried(nine, day, 1500, rules)), ["2026-12-24T23:45", "2026-12-25T00:45"]);
    assert.deepEqual(write(carried(nine, day, -90, rules)), ["2026-12-24T00:00", "2026-12-24T01:00"]);
  });
  it("stays within hours that end before midnight", () => {
    const short = { step: 15, hours: [7, 20] as const };
    assert.deepEqual(write(carried(nine, day, 1190, short)), ["2026-12-24T19:00", "2026-12-24T20:00"]);
    assert.deepEqual(write(carried(nine, day, 0, short)), ["2026-12-24T07:00", "2026-12-24T08:00"]);
    assert.deepEqual(
      stepped(span("2026-12-24T07:00", "2026-12-24T08:00"), -1, short),
      span("2026-12-24T07:00", "2026-12-24T08:00"),
    );
  });
  it("isn't drawn or stretched past the hours shown", () => {
    const short = { step: 15, hours: [8, 18] as const };
    const five = stampOf("2026-12-24T17:05");
    const late = span("2026-12-24T17:00", "2026-12-24T18:00");
    assert.deepEqual(drawn(five, day, 1110, short), late);
    assert.deepEqual(write(drawn(five, day, 440, short)), ["2026-12-24T08:00", "2026-12-24T17:15"]);
    assert.deepEqual(stretched(span("2026-12-24T17:00", "2026-12-24T17:30"), "end", day, 1110, short), late);
    assert.deepEqual(write(stretched(nine, "start", day, 440, short)), ["2026-12-24T08:00", "2026-12-24T10:00"]);
    assert.deepEqual(lengthened(late, 1, short), late);
    // Open to midnight, it may end the next day.
    assert.deepEqual(write(stretched(late, "end", day, 1470, { step: 15, hours: [8, 24] })), [
      "2026-12-24T17:00",
      "2026-12-25T00:30",
    ]);
  });
  it("knows the first day shown that it touches", () => {
    const stay = span("2026-12-20", "2026-12-23");
    assert.equal(seenOn(stay, [day - 3, day - 2, day]), day - 3);
    assert.equal(seenOn(stay, [day - 1, day]), undefined);
    assert.equal(seenOn({ start: nine.start, end: nine.start }, [day]), day);
  });
  it("crosses the night the clocks change like any other", () => {
    const night = span("2026-03-29T00:30", "2026-03-29T04:30");
    assert.deepEqual(write(carried(night, stampOf("2026-03-29") / DAY, 90, rules)), [
      "2026-03-29T01:30",
      "2026-03-29T05:30",
    ]);
  });
  it("pulls either edge, never past the other", () => {
    assert.deepEqual(write(stretched(nine, "end", ...at(nine.end + 38), rules)), [
      "2026-12-24T09:00",
      "2026-12-24T10:45",
    ]);
    assert.deepEqual(write(stretched(nine, "end", ...at(nine.start - 300), rules)), [
      "2026-12-24T09:00",
      "2026-12-24T09:15",
    ]);
    assert.deepEqual(write(stretched(nine, "start", ...at(nine.end + 300), rules)), [
      "2026-12-24T09:45",
      "2026-12-24T10:00",
    ]);
    assert.deepEqual(write(stretched(nine, "end", ...at(nine.end + DAY), rules)), [
      "2026-12-24T09:00",
      "2026-12-25T10:00",
    ]);
    const ten = span("2026-12-24T09:00", "2026-12-24T09:10");
    assert.deepEqual(stretched(ten, "end", ...at(ten.end - 100), rules), ten);
  });
  it("draws down, up and hardly at all", () => {
    const seven = stampOf("2026-12-24T09:07");
    assert.deepEqual(write(drawn(seven, ...at(seven + 60), rules)), ["2026-12-24T09:00", "2026-12-24T10:00"]);
    assert.deepEqual(write(drawn(seven, ...at(seven - 60), rules)), ["2026-12-24T08:00", "2026-12-24T09:15"]);
    assert.deepEqual(write(drawn(seven, ...at(seven + 1), rules)), ["2026-12-24T09:00", "2026-12-24T09:15"]);
  });
  it("makes an hour of a press, from the half hour, within the day", () => {
    assert.deepEqual(write(pressed(stampOf("2026-12-24T09:50"), 15, [0, 24])), [
      "2026-12-24T09:30",
      "2026-12-24T10:30",
    ]);
    assert.deepEqual(write(pressed(stampOf("2026-12-24T23:40"), 15, [0, 24])), [
      "2026-12-24T23:30",
      "2026-12-25T00:00",
    ]);
  });
  it("moves and stretches by days", () => {
    const stay = span("2026-12-24", "2026-12-26");
    assert.deepEqual(write(byDays(stay, 7)), ["2026-12-31T00:00", "2027-01-02T00:00"]);
    assert.deepEqual(stretchedDays(stay, "end", day + 4), span("2026-12-24", "2026-12-29"));
    assert.deepEqual(stretchedDays(stay, "end", day - 4), span("2026-12-24", "2026-12-25"));
    assert.deepEqual(stretchedDays(stay, "start", day + 9), span("2026-12-25", "2026-12-26"));
    assert.deepEqual(drawnDays(day + 2, day), span("2026-12-24", "2026-12-27"));
  });
  it("goes from an odd time to the next whole step, and on past midnight", () => {
    const odd = span("2026-12-24T09:10", "2026-12-24T09:40");
    assert.deepEqual(write(stepped(odd, 1, rules)), ["2026-12-24T09:15", "2026-12-24T09:45"]);
    assert.deepEqual(write(stepped(odd, -1, rules)), ["2026-12-24T09:00", "2026-12-24T09:30"]);
    const late = span("2026-12-24T23:45", "2026-12-25T00:15");
    assert.deepEqual(write(stepped(late, 1, rules)), ["2026-12-25T00:00", "2026-12-25T00:30"]);
    assert.deepEqual(write(lengthened(nine, -1, rules)), ["2026-12-24T09:00", "2026-12-24T09:45"]);
    const least = span("2026-12-24T09:00", "2026-12-24T09:15");
    assert.deepEqual(lengthened(least, -1, rules), least);
  });
});
