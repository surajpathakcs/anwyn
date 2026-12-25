import assert from "node:assert/strict";
import { it, mock } from "node:test";
import { rgbOf } from "./contrast";
import { toSVG } from "./svg";

it("reads hex, rgb(), hsl() and names, and nothing else", () => {
  const round = (text: string) => rgbOf(text)?.map((n) => Math.round(n * 100) / 100);
  assert.deepEqual(round("#fff8"), [255, 255, 255, 0.53]);
  assert.deepEqual(round("rgb(10, 20, 30)"), [10, 20, 30, 1]);
  assert.deepEqual(round("rgba(100% 0% 0% / 50%)"), [255, 0, 0, 0.5]);
  assert.deepEqual(round("hsl(240deg 100% 50%)"), [0, 0, 255, 1]);
  assert.deepEqual(round("White"), [255, 255, 255, 1]);
  assert.deepEqual(round("transparent"), [0, 0, 0, 0]);
  for (const text of ["var(--ink)", "oklch(0.2 0 0)", "rgb(1 2)", "tomato", "#12345"]) assert.equal(rgbOf(text), null);
});

it("warns of what can't be read, or can't be told", () => {
  const warn = mock.method(console, "warn", () => undefined);
  toSVG({ value: "x", colour: "rgb(160 160 160)" });
  toSVG({ value: "x", ground: "transparent" });
  toSVG({ value: "x", colour: "var(--ink)" });
  assert.deepEqual(
    warn.mock.calls.map((call) => /alike|see-through|can't tell whether/.exec(String(call.arguments[0]))?.[0]),
    ["alike", "see-through", "can't tell whether"],
  );
  warn.mock.restore();
});
