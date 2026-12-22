import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { makeZone } from "./zone";

const H = 3600000;

describe("zone", () => {
  it("offsets", () => {
    assert.equal(makeZone("Asia/Kathmandu", 85.3).offset(Date.UTC(2026, 11, 21)), 345);
    const l = makeZone("Europe/London", 0);
    assert.equal(l.offset(Date.UTC(2026, 0, 15)), 0);
    assert.equal(l.offset(Date.UTC(2026, 6, 1)), 60);
  });

  it("minutes after local midnight", () => {
    assert.equal(makeZone("Asia/Kathmandu", 85.3).minutes(Date.UTC(2026, 11, 21, 6, 15)), 720);
  });

  it("unknown zone falls back to mean solar time", () => {
    const z = makeZone("Nowhere/Nope", 90);
    assert.equal(z.valid, false);
    assert.equal(z.offset(Date.UTC(2026, 0, 1)), 360);
  });

  it("London when the clocks go forward", () => {
    const z = makeZone("Europe/London", 0);
    const start = z.dayStart(Date.UTC(2026, 2, 29, 13));
    assert.equal(start, Date.UTC(2026, 2, 29));
    assert.equal(z.dayEnd(start), Date.UTC(2026, 2, 29, 23));
    assert.equal(z.dayEnd(start) - start, 23 * H);
    assert.equal(z.at(start, 600), Date.UTC(2026, 2, 29, 9));
    assert.equal(z.at(start, 60), Date.UTC(2026, 2, 29));
    assert.equal(z.minutes(z.at(start, 60)), 0);
    assert.equal(z.at(start, 120), Date.UTC(2026, 2, 29, 1));
  });

  it("London when the clocks go back", () => {
    const z = makeZone("Europe/London", 0);
    const start = z.dayStart(Date.UTC(2026, 9, 25, 13));
    assert.equal(start, Date.UTC(2026, 9, 24, 23));
    assert.equal(z.dayEnd(start), Date.UTC(2026, 9, 26));
    assert.equal(z.at(start, 60), Date.UTC(2026, 9, 25));
    assert.equal(z.at(start, 120), Date.UTC(2026, 9, 25, 2));
  });
});
