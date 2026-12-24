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
  stepped,
  stretched,
  stretchedDays,
} from "./move";
import { DAY, stampOf, writeStamp, type Span } from "./stamps";

const rules = { step: 15, hours: [0, 24] as const };
const span = (start: string, end: string): Span => ({ start: stampOf(start), end: stampOf(end) });
const write = ({ start, end }: Span): string[] => [writeStamp(start, false), writeStamp(end, false)];
const nine = span("2026-12-24T09:00", "2026-12-24T10:00");
const day = stampOf("2026-12-24") / DAY;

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
  it("crosses the night the clocks change like any other", () => {
    const night = span("2026-03-29T00:30", "2026-03-29T04:30");
    assert.deepEqual(write(carried(night, stampOf("2026-03-29") / DAY, 90, rules)), [
      "2026-03-29T01:30",
      "2026-03-29T05:30",
    ]);
  });
  it("pulls either edge, never past the other", () => {
    assert.deepEqual(write(stretched(nine, "end", nine.end + 38, 15)), ["2026-12-24T09:00", "2026-12-24T10:45"]);
    assert.deepEqual(write(stretched(nine, "end", nine.start - 300, 15)), ["2026-12-24T09:00", "2026-12-24T09:15"]);
    assert.deepEqual(write(stretched(nine, "start", nine.end + 300, 15)), ["2026-12-24T09:45", "2026-12-24T10:00"]);
    assert.deepEqual(write(stretched(nine, "end", nine.end + DAY, 15)), ["2026-12-24T09:00", "2026-12-25T10:00"]);
    const ten = span("2026-12-24T09:00", "2026-12-24T09:10");
    assert.deepEqual(stretched(ten, "end", ten.end - 100, 15), ten);
  });
  it("draws down, up and hardly at all", () => {
    const at = stampOf("2026-12-24T09:07");
    assert.deepEqual(write(drawn(at, at + 60, 15)), ["2026-12-24T09:00", "2026-12-24T10:00"]);
    assert.deepEqual(write(drawn(at, at - 60, 15)), ["2026-12-24T08:00", "2026-12-24T09:15"]);
    assert.deepEqual(write(drawn(at, at + 1, 15)), ["2026-12-24T09:00", "2026-12-24T09:15"]);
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
    assert.deepEqual(write(lengthened(nine, -1, 15)), ["2026-12-24T09:00", "2026-12-24T09:45"]);
    const least = span("2026-12-24T09:00", "2026-12-24T09:15");
    assert.deepEqual(lengthened(least, -1, 15), least);
  });
});
