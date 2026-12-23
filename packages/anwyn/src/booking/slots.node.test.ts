import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { cityOf, groupSlots, knownZone, partOfDay, readSlots, timesOf, zoneName } from "./slots";

const at = (text: string): number => Date.parse(text);

describe("booking slots", () => {
  it("drops what isn't an instant, sorts and keeps one of each", () => {
    const read = readSlots([
      "2027-03-02T10:00:00Z",
      "soon",
      "2027-02-30T10:00:00Z",
      "2027-03-01T10:00:00",
      "2027-03-01T09:00:00Z",
      "2027-03-01T10:00:00+01:00",
      "2027-03-02T10:00Z",
    ]);
    assert.deepEqual(read, [at("2027-03-01T09:00:00Z"), at("2027-03-02T10:00:00Z")]);
  });

  it("keeps the clock right across a daylight-saving change", () => {
    // Britain goes forward on 28 March 2027 and back on 31 October.
    const days = groupSlots(readSlots(["2027-03-27T09:00:00Z", "2027-03-29T09:00:00Z"]), "Europe/London");
    assert.deepEqual(
      [...days].map(([day, slots]) => [day, slots[0].hour]),
      [
        ["2027-03-27", 9],
        ["2027-03-29", 10],
      ],
    );
    const twice = [at("2027-10-31T00:30:00Z"), at("2027-10-31T01:30:00Z")];
    assert.deepEqual(timesOf(twice, "en-GB", "Europe/London"), ["01:30 GMT+1", "01:30 GMT"]);
  });

  it("puts a slot on the day it is in Kathmandu", () => {
    const days = groupSlots([at("2027-03-01T18:00:00Z"), at("2027-03-01T18:15:00Z")], "Asia/Kathmandu");
    assert.deepEqual([...days.keys()], ["2027-03-01", "2027-03-02"]);
    assert.equal(days.get("2027-03-02")?.[0].hour, 0);
    assert.equal(zoneName("Asia/Katmandu", at("2027-03-01T00:00:00Z")), "Kathmandu (GMT+5:45)");
    assert.deepEqual(timesOf([at("2027-03-01T03:15:00Z")], "en-GB", "Asia/Kathmandu"), ["09:00"]);
  });

  it("names zones and parts of the day, and falls back from a bad zone", () => {
    assert.equal(knownZone("Mars/Olympus"), "UTC");
    assert.equal(cityOf("America/New_York"), "New York");
    assert.equal(zoneName("UTC", 0), "UTC");
    assert.deepEqual([11, 12, 17].map(partOfDay), ["morning", "afternoon", "evening"]);
  });
});
