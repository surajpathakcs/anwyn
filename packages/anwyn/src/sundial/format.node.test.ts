import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { captionExtra, clock, hourText, makeFormats, valueText } from "./format";
import type { SundialMoment } from "./types";
import { makeZone } from "./zone";

const zone = makeZone("Asia/Kathmandu", 85.324);
const NOON_UTC = Date.UTC(2026, 11, 21, 12, 0); // 17:45 in Kathmandu
const fmt = makeFormats("en-GB", false);
const time = (ms: number): string => clock(fmt.time, zone, ms);
const moment: SundialMoment = {
  time: NOON_UTC,
  live: true,
  altitude: -6,
  azimuth: 250,
  sunrise: Date.UTC(2026, 11, 21, 1, 7),
  sunset: Date.UTC(2026, 11, 21, 11, 30),
  polar: null,
  formatted: "17:45",
};

describe("sundial format", () => {
  it("shows times in the place's zone", () => {
    assert.equal(time(NOON_UTC), "17:45");
    assert.equal(hourText(fmt.hour, zone, NOON_UTC), "17");
  });

  it("says where the sun is, or why it is missing", () => {
    assert.equal(valueText(moment, time), "17:45. The sun is down; it set at 17:15.");
    assert.equal(
      valueText({ ...moment, altitude: 20.4, azimuth: 180 }, time),
      "17:45. The sun is 20° up, in the south.",
    );
    assert.equal(valueText({ ...moment, polar: "night" }, time), "17:45. The sun stays down all day today.");
  });

  it("adds to the caption only when there is something to say", () => {
    assert.equal(captionExtra({ ...moment, altitude: 10 }, null, time), "");
    assert.equal(captionExtra(moment, Date.UTC(2026, 11, 22, 1, 8), time), ". The sun comes back tomorrow at 6:53.");
    assert.equal(captionExtra(moment, null, time), ". The sun set at 17:15.");
    assert.equal(
      captionExtra({ ...moment, time: Date.UTC(2026, 11, 21, 0, 0) }, null, time),
      ". The sun comes back at 6:52.",
    );
  });
});
