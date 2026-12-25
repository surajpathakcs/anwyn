import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { sections } from "./sections";
import { codeOf, componentOf, looks, sites } from "./sites";

const docs = fileURLToPath(new URL("../", import.meta.url));

function light(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a: string, b: string): number => {
  const [dim, bright] = [light(a), light(b)].sort((x, y) => x - y);
  return (bright + 0.05) / (dim + 0.05);
};

test("a site has each part once", () => {
  for (const { name, parts } of sites) assert.equal(new Set(parts).size, parts.length, name);
});

test("the page we hand over imports what each section's file exports", () => {
  for (const { slug } of sections)
    assert.match(
      readFileSync(`${docs}sections/${slug}.tsx`, "utf8"),
      new RegExp(`export function ${componentOf(slug)}\\(`),
    );
});

test("every look can be read, in light and in dark", () => {
  for (const { name, light: day, dark: night } of looks)
    for (const [side, { background, foreground, muted }] of Object.entries({ day, night }))
      for (const ink of [foreground, muted])
        assert.ok(contrast(ink, background) >= 4.5, `${name}, ${side}: ${ink} on ${background}`);
});

test("the command fetches every part, in one go", () => {
  const [{ code }] = codeOf(["hero-name", "footer"], looks[0]);
  assert.equal(
    code,
    "npx shadcn@latest add \\\n  https://anwyn.surajpathak.com/r/section-hero-name.json \\\n  https://anwyn.surajpathak.com/r/section-footer.json",
  );
});
