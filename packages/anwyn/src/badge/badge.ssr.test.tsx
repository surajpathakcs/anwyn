import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Badge } from "./index";

it("Badge on the server says its words once", () => {
  const html = renderToString(
    <Badge tone="good" pulse count={120}>
      Paid
    </Badge>,
  );
  assert.match(html, /data-anwyn-theme="auto" data-anwyn-tone="good" data-anwyn-look="soft"/);
  assert.equal(html.split("Paid").length, 2);
  assert.match(html, />99\+</);
  assert.doesNotMatch(html, /role=|<button/);
});

/** What a clear colour looks like over a page's own. */
const over = (clear: string, ground: number[]): number[] => {
  const [r, g, b, a] = (/rgb\(([^)]+)\)/.exec(clear)?.[1] ?? "").split(/[\s/]+/).map(Number);
  return [r, g, b].map((channel, i) => channel * a + ground[i] * (1 - a));
};
const hex = (colour: string): number[] => [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16));
const light = (rgb: number[]): number => {
  const [r, g, b] = rgb.map((channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: number[], b: number[]): number => {
  const [low, high] = [light(a), light(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
};

it("Badge can be read in every tone and look, light and dark", () => {
  const css = readFileSync(join(import.meta.dirname, "badge.css"), "utf8");
  const tones = [
    ...css.matchAll(/--anwyn-badge-color: (#\w{6});\s+(?:--anwyn-badge-ink: #\w{6};\s+)?--anwyn-badge-bed: ([^;]+);/g),
  ];
  assert.equal(tones.length, 10);
  tones.forEach(([, colour, bed], i) => {
    const [page, ink] = i % 2 ? ["#1a1a18", "#171717"] : ["#f6f6f6", "#ffffff"];
    for (const [ground, words] of [
      [over(bed, hex(page)), hex(colour)],
      [hex(page), hex(colour)],
      [hex(colour), hex(ink)],
    ])
      assert.ok(contrast(ground, words) >= 4.5, `${colour} on ${ground.join()}`);
  });
});
