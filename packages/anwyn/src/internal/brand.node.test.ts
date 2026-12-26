import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const sheets = readdirSync(root, { recursive: true, encoding: "utf8" })
  .filter((file) => file.endsWith(".css"))
  .map((file) => ({ file: file.replaceAll("\\", "/"), css: readFileSync(`${root}/${file}`, "utf8") }));

describe("the brand", () => {
  it("is only ever read with something to fall back on, and never set by a piece", () => {
    for (const { file, css } of sheets) {
      assert.doesNotMatch(css, /--anwyn-(brand|brand-ink|radius)\s*:/, `${file} sets it for everyone`);
      assert.doesNotMatch(css, /var\(--anwyn-(brand|brand-ink|radius)\)/, `${file} breaks when it isn't set`);
    }
  });

  it("changes the words wherever it changes what they are on", () => {
    // These fill with it, but write nothing on it.
    const wordless = [
      "progress/",
      "data-table/",
      "table/",
      "markdown/",
      "chart/",
      "toggle-group/marks",
      "button/animated",
    ];
    for (const { file, css } of sheets) {
      if (!css.includes("var(--anwyn-brand,") || wordless.some((name) => file.startsWith(name))) continue;
      assert.match(css, /var\(--anwyn-brand-ink,/, `${file} fills with the brand but keeps its own ink`);
    }
  });
});
