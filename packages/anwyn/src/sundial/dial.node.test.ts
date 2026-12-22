import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DEG } from "../internal/math";
import { compass, dialDay, shadowLength, shadowPath, wallHours } from "./dial";
import { makeZone } from "./zone";

const near = (a: number, b: number, tol: number, msg: string): void =>
  assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);
const H = 3600000;
const label = (ms: number): string => String(new Date(ms).getUTCHours());

function day(tz: string, lat: number, lon: number, y: number, m: number, d: number) {
  const z = makeZone(tz, lon);
  return { z, dd: dialDay(z, Date.UTC(y, m - 1, d, 12), lat, lon, label) };
}
const bearing = (x: number, y: number): number => (Math.atan2(x, -y) / DEG + 360) % 360;
const angleTo = (a: number, b: number): number => {
  const d = Math.abs(a - b) % 360;
  return Math.min(d, 360 - d);
};

describe("dial", () => {
  it("shadow length", () => {
    near(shadowLength(17 * DEG), 158, 0.001, "capped");
    near(shadowLength(45 * DEG), 49, 0.001, "45 degrees");
  });

  it("shadow path", () => {
    assert.equal(shadowPath(-0.1, 0), "");
    const path = shadowPath(30 * DEG, Math.PI);
    const tip = /L([-\d.]+) ([-\d.]+)A/.exec(path);
    assert.ok(tip);
    assert.ok(Number(tip[2]) < 0, "shadow points north (up)");
  });

  it("compass words", () => {
    assert.equal(compass(0), "north");
    assert.equal(compass(225), "south-west");
    assert.equal(compass(359), "north");
  });

  it("wallHours", () => {
    const l = makeZone("Europe/London", 0);
    const fwd = wallHours(l, Date.UTC(2026, 2, 29));
    assert.equal(fwd.length, 24);
    assert.ok(Number.isNaN(fwd[1]));
    const rest = fwd.filter((_, i) => i !== 1);
    assert.ok(rest.every((v, i) => Number.isFinite(v) && (i === 0 || v > rest[i - 1])));
    const back = wallHours(l, Date.UTC(2026, 9, 24, 23));
    assert.ok(back.every((v, i) => Number.isFinite(v) && (i === 0 || v > back[i - 1])));
    assert.equal(back[1], Date.UTC(2026, 9, 25));
    assert.equal(back[2], Date.UTC(2026, 9, 25, 2));
    const k = makeZone("Asia/Kathmandu", 85.3);
    const hrs = wallHours(k, Date.UTC(2026, 11, 20, 18, 15));
    hrs.forEach((v, h) => assert.equal(v, Date.UTC(2026, 11, 20, 18, 15) + h * H));
  });

  it("Kathmandu in December", () => {
    const { dd } = day("Asia/Kathmandu", 27.7172, 85.324, 2026, 12, 21);
    assert.deepEqual(
      dd.hours.map((h) => h.hour),
      [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17],
    );
    const noon = dd.hours.find((h) => h.hour === 12);
    assert.ok(noon);
    assert.ok(angleTo(bearing(noon.x2, noon.y2), 0) < 1, "noon mark points north");
    near(dd.sun.sunrise ?? NaN, Date.UTC(2026, 11, 21, 1, 4, 58), 60000, "sunrise");
    near(dd.sun.sunset ?? NaN, Date.UTC(2026, 11, 21, 11, 28, 17), 60000, "sunset");
    assert.equal(dd.from, (dd.sun.sunrise ?? NaN) - 45 * 60000);
    assert.equal(dd.to, (dd.sun.sunset ?? NaN) + 45 * 60000);
    assert.ok(dd.curve.startsWith("M"));
  });

  it("Sydney at 13:00 points south", () => {
    const { dd } = day("Australia/Sydney", -33.8688, 151.2093, 2026, 12, 21);
    const one = dd.hours.find((h) => h.hour === 13);
    assert.ok(one);
    assert.ok(angleTo(bearing(one.x2, one.y2), 171.2) < 10);
    assert.ok(Math.abs(one.x2) < 40);
    assert.ok(one.y2 > 0);
  });

  it("London on the day the clocks go forward", () => {
    const { dd } = day("Europe/London", 51.5074, -0.1278, 2026, 3, 29);
    assert.equal(dd.end - dd.start, 23 * H);
    assert.ok(!dd.hours.some((h) => h.hour === 1));
    near(dd.sun.sunrise ?? NaN, Date.UTC(2026, 2, 29, 5, 42, 52), 60000, "sunrise");
    near(dd.sun.sunset ?? NaN, Date.UTC(2026, 2, 29, 18, 28, 42), 60000, "sunset");
  });

  it("polar days", () => {
    for (const [tz, lat, lon] of [
      ["Europe/Oslo", 69.6492, 18.9553],
      ["Arctic/Longyearbyen", 78.2232, 15.6267],
    ] as const) {
      const night = day(tz, lat, lon, 2026, 12, 21).dd;
      assert.equal(night.hours.length, 0);
      assert.equal(night.curve, "");
      assert.equal(night.sun.polar, "night");
      assert.equal(night.from, night.start);
      assert.equal(night.to, night.end - 60000);
      const sun = day(tz, lat, lon, 2026, 6, 21).dd;
      assert.equal(sun.sun.polar, "day");
      assert.equal(sun.sun.sunrise, null);
      assert.equal(sun.sun.sunset, null);
      assert.equal(sun.hours.length, 24);
      assert.equal(sun.from, sun.start);
      assert.equal(sun.to, sun.end - 60000);
    }
  });
});
