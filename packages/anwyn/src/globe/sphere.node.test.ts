import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { arc, axes, dot, face, lightAt, linePath, middle, project, sunAt, toVec, wrap } from "./sphere";
import { nightPath, ringPath, toVecs, unpack } from "./shape";
import { DESERTS, FORESTS, ICE, LAKES, LAND, PLATEAUS, RANGES } from "./world";

const near = (a: number, b: number, by: number, what: string): void =>
  assert.ok(Math.abs(wrap(a - b)) <= by, `${what}: ${String(a)}, not ${String(b)}`);

describe("the sun over the world", () => {
  // From the US Naval Observatory's equinox and solstice, and the equation of time on the day (noon is 12:00 less that).
  const known = [
    ["equinox in March", Date.UTC(2026, 2, 20, 14, 46), 0, -39.6],
    ["solstice in June", Date.UTC(2026, 5, 21, 8, 24), 23.44, 54.45],
    ["solstice in December", Date.UTC(2026, 11, 21, 20, 50), -23.44, -132.95],
    ["early November, when it runs 16 minutes ahead", Date.UTC(2026, 10, 3, 12), -15.1, -4.1],
  ] as const;
  for (const [what, at, lat, lng] of known)
    it(what, () => {
      near(sunAt(at).lat, lat, 0.12, "latitude");
      near(sunAt(at).lng, lng, 0.25, "longitude");
    });
  it("says day, dusk and night where they are", () => {
    const { lat, lng } = sunAt(Date.UTC(2026, 11, 21, 12));
    const sun = toVec(lat, lng);
    const at = (a: number, b: number): string => lightAt(toVec(a, b), sun);
    assert.equal(at(51.5, 0), "day");
    assert.equal(at(27.7, 81), "dusk", "the west of Nepal, minutes after sunset");
    assert.equal(at(-33.9, 151.2), "night");
    assert.equal(at(78.2, 15.6), "night", "Svalbard at noon in December");
    assert.equal(at(-77.8, 166.7), "day", "McMurdo at midnight in December");
  });
});

describe("the ball", () => {
  it("puts what it faces in the middle, east to the right and north up", () => {
    const view = axes({ lat: 40, lng: -100 });
    const [x, y, z] = project(toVec(40, -100), view);
    assert.ok(Math.hypot(x, y) < 1e-9 && z > 0.999);
    assert.ok(project(toVec(40, -90), view)[0] > 0.1);
    assert.ok(project(toVec(50, -100), view)[1] > 0.1);
  });
  it("finds the middle of places across the date line, and copes with none and with opposites", () => {
    near(
      middle([
        [0, 170],
        [0, -170],
      ]).lng,
      180,
      1e-6,
      "middle",
    );
    assert.ok(Number.isFinite(middle([]).lat));
    assert.deepEqual(
      middle([
        [0, 0],
        [0, 180],
      ]),
      middle([]),
    );
    assert.equal(face(90, 10).lat, 50);
  });
  it("lifts a route off the ground between its ends, also between places that are opposite or the same", () => {
    const { air, ground } = arc(toVec(0, 0), toVec(0, 90));
    assert.ok(Math.abs(dot(air[0], air[0]) - 1) < 1e-9);
    assert.ok(Math.hypot(...air[28]) > 1.05 && Math.abs(Math.hypot(...ground[28]) - 1) < 1e-9);
    for (const to of [toVec(0, 180), toVec(0, 0)])
      assert.ok(arc(toVec(0, 0), to).air.every((v) => v.every(Number.isFinite)));
  });
  it("leaves out the part of a route behind the world, and what isn't drawn yet", () => {
    const { air } = arc(toVec(0, -60), toVec(0, 60));
    const front = axes({ lat: 0, lng: 0 });
    assert.equal(linePath(air, front, 1).split("M").length, 2);
    assert.ok(linePath(air, front, 0.5).length < linePath(air, front, 1).length);
    assert.equal(linePath(arc(toVec(0, -10), toVec(0, 10)).air, axes({ lat: 0, lng: 180 }), 1), "");
  });
});

describe("the shape of the world", () => {
  it("unpacks to rings within the world", () => {
    for (const [packed, by] of [
      [LAND, 10],
      [LAKES, 10],
      [RANGES, 2],
      [PLATEAUS, 2],
      [DESERTS, 2],
      [FORESTS, 2],
      [ICE, 4],
    ] as const) {
      const rings = unpack(packed, by);
      assert.ok(rings.length > 0 && rings.every((ring) => ring.length > 2));
      assert.ok(rings.flat().every(([x, y]) => Math.abs(x) <= 180.5 && Math.abs(y) <= 90));
    }
  });
  it("has land and sea where they are", () => {
    const land = unpack(LAND, 10);
    const on = (lat: number, lng: number): boolean => {
      let inside = false;
      for (const ring of land)
        ring.forEach(([x, y], i) => {
          const [px, py] = ring[(i || ring.length) - 1];
          if (y > lat !== py > lat && lng < ((px - x) * (lat - y)) / (py - y) + x) inside = !inside;
        });
      return inside;
    };
    for (const [lat, lng] of [
      [27.7, 85.3],
      [57.3, -5],
      [-1.3, 36.8],
      [-25, 134],
      [40, -100],
      [36, 138.5],
    ])
      assert.ok(on(lat, lng), `land at ${String(lat)}, ${String(lng)}`);
    for (const [lat, lng] of [
      [0, -30],
      [45, -40],
      [35, 18],
      [0, 160],
      [-40, 80],
    ])
      assert.ok(!on(lat, lng), `sea at ${String(lat)}, ${String(lng)}`);
  });
  it("draws only what's on this side", () => {
    const square = toVecs([
      [
        [-10, -10],
        [10, -10],
        [10, 10],
        [-10, 10],
      ],
    ]);
    assert.match(ringPath(square, axes({ lat: 0, lng: 0 }), 0.01), /^M.*Z$/);
    assert.equal(ringPath(square, axes({ lat: 0, lng: 180 }), 0.01), "");
  });
  it("has no dark side with the sun behind you, and only that with it behind the world", () => {
    assert.equal(nightPath(toVec(0, 0), axes({ lat: 0, lng: 0 })), "");
    assert.match(nightPath(toVec(0, 180), axes({ lat: 0, lng: 0 })), /^M-1 0A1 1/);
    // How much of what's seen is dark: half with the sun at the side, more with it further round.
    const dark = (lng: number): number => {
      const at =
        nightPath(toVec(20, lng), axes({ lat: 0, lng: 0 }))
          .match(/-?[\d.]+/g)
          ?.map(Number) ?? [];
      let area = 0;
      for (let i = 0; i < at.length; i += 2)
        area += at[i] * at[(i + 3) % at.length] - at[(i + 2) % at.length] * at[i + 1];
      return Math.abs(area) / 2 / Math.PI;
    };
    assert.ok(Math.abs(dark(90) - 0.5) < 0.02 && dark(30) < 0.15 && dark(-150) > 0.85, [90, 30, -150].map(dark).join());
  });
});
