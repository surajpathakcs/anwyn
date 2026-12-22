import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DEG } from "../internal/math";
import { declination, sunDay, sunPosition, transit, type SunPosition } from "./sun";
import { makeZone } from "./zone";

const near = (a: number, b: number, tol: number, msg: string): void =>
  assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);
const angle = (a: number, b: number): number => {
  const d = Math.abs(a - b) % 360;
  return Math.min(d, 360 - d);
};

interface Place {
  lat: number;
  lon: number;
  tz: string;
}
const KTM: Place = { lat: 27.7172, lon: 85.324, tz: "Asia/Kathmandu" };
const GRW: Place = { lat: 51.4779, lon: -0.0015, tz: "Europe/London" };
const LON: Place = { lat: 51.5074, lon: -0.1278, tz: "Europe/London" };
const SYD: Place = { lat: -33.8688, lon: 151.2093, tz: "Australia/Sydney" };
const TRO: Place = { lat: 69.6492, lon: 18.9553, tz: "Europe/Oslo" };
const LYR: Place = { lat: 78.2232, lon: 15.6267, tz: "Arctic/Longyearbyen" };

function dayOf(pl: Place, y: number, m: number, d: number) {
  const z = makeZone(pl.tz, pl.lon);
  const start = z.dayStart(Date.UTC(y, m - 1, d, 12));
  return { z, start, end: z.dayEnd(start) };
}
const local = (pl: Place, y: number, m: number, d: number, hh: number, mm: number, ss = 0): number => {
  const { z, start } = dayOf(pl, y, m, d);
  return z.at(start, hh * 60 + mm) + ss * 1000;
};
const pos = (pl: Place, ms: number): SunPosition => sunPosition(ms, pl.lat, pl.lon, { altitude: 0, azimuth: 0 });

function extremes(pl: Place, y: number, m: number, d: number): { hi: number; lo: number } {
  const { start, end } = dayOf(pl, y, m, d);
  const p: SunPosition = { altitude: 0, azimuth: 0 };
  let hi = -Infinity;
  let lo = Infinity;
  for (let t = start; t < end; t += 60000) {
    const a = sunPosition(t, pl.lat, pl.lon, p).altitude / DEG;
    if (a > hi) hi = a;
    if (a < lo) lo = a;
  }
  return { hi, lo };
}

describe("sun", () => {
  it("declination at the equinox and solstice", () => {
    near(declination(Date.UTC(2026, 2, 20, 14, 46)), 0, 0.05, "equinox");
    near(declination(Date.UTC(2026, 5, 21, 8, 24)), 23.44, 0.02, "solstice");
  });

  it("solar noon in London in November", () => {
    near(
      transit(Date.UTC(2026, 10, 3), Date.UTC(2026, 10, 4), 51.5, 0),
      Date.UTC(2026, 10, 3, 11, 43, 15),
      60000,
      "noon",
    );
  });

  it("Kathmandu on 2026-12-21", () => {
    const { start, end } = dayOf(KTM, 2026, 12, 21);
    const s = sunDay(start, end, KTM.lat, KTM.lon);
    near(s.sunrise ?? NaN, local(KTM, 2026, 12, 21, 6, 49, 58), 60000, "sunrise");
    near(s.sunset ?? NaN, local(KTM, 2026, 12, 21, 17, 13, 17), 60000, "sunset");
    assert.equal(s.polar, null);
    const noon = transit(start, end, KTM.lat, KTM.lon);
    near(noon, local(KTM, 2026, 12, 21, 12, 1, 38), 60000, "noon");
    const p = pos(KTM, noon);
    near(p.altitude / DEG, 38.85, 0.05, "noon altitude");
    near(angle(p.azimuth / DEG, 180), 0, 0.1, "noon azimuth");
    const at12 = pos(KTM, local(KTM, 2026, 12, 21, 12, 0));
    near(at12.altitude / DEG, 38.85, 0.1, "12:00 alt");
    near(at12.azimuth / DEG, 179.52, 0.1, "12:00 az");
    const at15 = pos(KTM, local(KTM, 2026, 12, 21, 15, 0));
    near(at15.altitude / DEG, 23.18, 0.1, "15:00 alt");
    near(at15.azimuth / DEG, 224.47, 0.1, "15:00 az");
    near(pos(KTM, local(KTM, 2026, 12, 21, 6, 0)).altitude / DEG, -10.97, 0.1, "06:00");
    near(pos(KTM, local(KTM, 2026, 12, 21, 7, 0)).altitude / DEG, 1.15, 0.1, "07:00");
    near(pos(KTM, local(KTM, 2026, 12, 21, 17, 0)).altitude / DEG, 1.79, 0.1, "17:00");
  });

  it("Kathmandu in June", () => {
    const { start, end } = dayOf(KTM, 2026, 6, 21);
    const s = sunDay(start, end, KTM.lat, KTM.lon);
    near(s.sunrise ?? NaN, local(KTM, 2026, 6, 21, 5, 8, 31), 60000, "sunrise");
    near(s.sunset ?? NaN, local(KTM, 2026, 6, 21, 19, 2, 24), 60000, "sunset");
  });

  it("Greenwich and London at the June solstice (BST)", () => {
    const g = dayOf(GRW, 2026, 6, 21);
    const sg = sunDay(g.start, g.end, GRW.lat, GRW.lon);
    near(sg.sunrise ?? NaN, local(GRW, 2026, 6, 21, 4, 42, 45), 60000, "greenwich sunrise");
    near(sg.sunset ?? NaN, local(GRW, 2026, 6, 21, 21, 20, 53), 60000, "greenwich sunset");
    const noon = transit(g.start, g.end, GRW.lat, GRW.lon);
    near(noon, local(GRW, 2026, 6, 21, 13, 1, 50), 60000, "greenwich noon");
    near(pos(GRW, noon).altitude / DEG, 61.96, 0.05, "greenwich noon altitude");
    const l = dayOf(LON, 2026, 6, 21);
    const sl = sunDay(l.start, l.end, LON.lat, LON.lon);
    near(sl.sunrise ?? NaN, local(LON, 2026, 6, 21, 4, 43, 6), 60000, "london sunrise");
    near(sl.sunset ?? NaN, local(LON, 2026, 6, 21, 21, 21, 33), 60000, "london sunset");
  });

  it("London on the clock-change days", () => {
    const fwd = dayOf(LON, 2026, 3, 29);
    assert.equal(fwd.end - fwd.start, 23 * 3600000);
    const s = sunDay(fwd.start, fwd.end, LON.lat, LON.lon);
    near(s.sunrise ?? NaN, local(LON, 2026, 3, 29, 6, 42, 52), 60000, "sunrise");
    near(s.sunset ?? NaN, local(LON, 2026, 3, 29, 19, 28, 42), 60000, "sunset");
    const back = dayOf(LON, 2026, 10, 25);
    assert.equal(back.end - back.start, 25 * 3600000);
  });

  it("Sydney at the December solstice", () => {
    const { start, end } = dayOf(SYD, 2026, 12, 21);
    const s = sunDay(start, end, SYD.lat, SYD.lon);
    near(s.sunrise ?? NaN, local(SYD, 2026, 12, 21, 5, 40, 38), 60000, "sunrise");
    near(s.sunset ?? NaN, local(SYD, 2026, 12, 21, 20, 5, 23), 60000, "sunset");
    const noon = transit(start, end, SYD.lat, SYD.lon);
    near(noon, local(SYD, 2026, 12, 21, 12, 53, 1), 60000, "noon");
    const p = pos(SYD, noon);
    near(p.altitude / DEG, 79.56, 0.1, "altitude");
    near(angle(p.azimuth / DEG, 0), 0, 0.05, "due north");
  });

  it("polar night and polar day", () => {
    for (const [pl, mo, polar, hi, lo] of [
      [TRO, 12, "night", -3.08, null],
      [TRO, 6, "day", null, 3.08],
      [LYR, 12, "night", -11.66, null],
      [LYR, 6, "day", null, 11.66],
    ] as const) {
      const { start, end } = dayOf(pl, 2026, mo, 21);
      const s = sunDay(start, end, pl.lat, pl.lon);
      assert.equal(s.polar, polar);
      assert.equal(s.sunrise, null);
      assert.equal(s.sunset, null);
      const e = extremes(pl, 2026, mo, 21);
      if (hi !== null) near(e.hi, hi, 0.05, "highest");
      if (lo !== null) near(e.lo, lo, 0.05, "lowest");
    }
  });

  it("writes into the object it is given, with azimuth in [0, 2π)", () => {
    const out: SunPosition = { altitude: 0, azimuth: 0 };
    assert.equal(sunPosition(Date.UTC(2026, 0, 1), 10, 20, out), out);
    for (let t = 0; t < 86400000; t += 1800000) {
      const a = sunPosition(Date.UTC(2026, 5, 1) + t, -20, 140, out).azimuth;
      assert.ok(a >= 0 && a < 2 * Math.PI);
    }
  });
});
