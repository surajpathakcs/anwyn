// A className must be able to change the outside of a piece. Tailwind's utilities sit in a layer, so they only win over
// what a piece keeps in @layer base. This gives each root the utilities people reach for first.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import type { Browser } from "playwright-core";
import { launch } from "./helpers";

const dist = join(import.meta.dirname, "..", "..", "dist");

const utilities: Record<string, [css: string, property: string, value: string]> = {
  hidden: ["display: none", "display", "none"],
  absolute: ["position: absolute", "position", "absolute"],
  padding: ["padding: 13px", "padding-left", "13px"],
  margin: ["margin: 13px", "margin-top", "13px"],
  width: ["width: 123px", "width", "123px"],
  radius: ["border-radius: 13px", "border-top-left-radius", "13px"],
  background: ["background-color: rgb(1, 2, 3)", "background-color", "rgb(1, 2, 3)"],
  colour: ["color: rgb(1, 2, 3)", "color", "rgb(1, 2, 3)"],
  size: ["font-size: 13px", "font-size", "13px"],
};

/** Each root, by its classes, with what it may refuse because it's drawn from a variable instead. */
const roots: Record<string, string[]> = {
  "anwyn-button": [],
  "anwyn-button anwyn-button-roll": [],
  "anwyn-button anwyn-button-liquid": [],
  "anwyn-button anwyn-button-magnetic": [],
  "anwyn-button anwyn-button-glass": [],
  "anwyn-button anwyn-button-hold": [],
  "anwyn-button anwyn-button-like": [],
  "anwyn-button anwyn-button-morph": [],
  "anwyn-button anwyn-button-expand": [],
  "anwyn-button-slide": [],
  "anwyn-alert": [],
  "anwyn-approach": [],
  "anwyn-avatar": [],
  "anwyn-avatar-group": [],
  "anwyn-badge": [],
  "anwyn-cal": [],
  "anwyn-chat": [],
  "anwyn-code": [],
  "anwyn-color": [],
  "anwyn-compare": [],
  "anwyn-counter": [],
  "anwyn-crumbs": [],
  "anwyn-develop": [],
  "anwyn-dock": ["padding"],
  "anwyn-dust": [],
  "anwyn-embed": [],
  "anwyn-filters": [],
  "anwyn-glass": [],
  "anwyn-grid": [],
  "anwyn-hc": [],
  "anwyn-letter": [],
  "anwyn-liquid": [],
  "anwyn-marquee": [],
  "anwyn-masked": [],
  "anwyn-mention": [],
  "anwyn-pages": [],
  "anwyn-phone": [],
  "anwyn-pond": [],
  "anwyn-popover": [],
  "anwyn-resize": [],
  "anwyn-rating": [],
  "anwyn-scene": [],
  "anwyn-scroll": [],
  "anwyn-select": [],
  "anwyn-selection": [],
  "anwyn-sideways": [],
  "anwyn-skeleton": [],
  "anwyn-sortable": [],
  "anwyn-stack": [],
  "anwyn-sundial": [],
  "anwyn-swipe": [],
  "anwyn-tag": [],
  "anwyn-theme": ["padding", "width", "radius", "background"],
  "anwyn-timeline": [],
  "anwyn-toggle": [],
  "anwyn-toggles": [],
  "anwyn-tree": [],
  "anwyn-video": [],
};

describe("a className on a piece", () => {
  let browser: Browser;
  before(async () => {
    browser = await launch();
  });
  after(() => browser.close());

  for (const first of ["the piece's", "Tailwind's"]) {
    it(`wins with ${first} stylesheet first`, async () => {
      const ours = readdirSync(dist)
        .filter((file) => file.endsWith(".css"))
        .map((file) => readFileSync(join(dist, file), "utf8"));
      const theirs = `@layer theme, base, components, utilities; @layer utilities { ${Object.entries(utilities)
        .map(([name, [css]]) => `.u-${name} { ${css} }`)
        .join(" ")} }`;
      const sheets = first === "Tailwind's" ? [theirs, ...ours] : [...ours, theirs];
      const page = await browser.newPage();
      await page.setContent(sheets.map((css) => `<style>${css}</style>`).join("") + "<div id=stage></div>");
      const refused = await page.evaluate(
        ([names, wanted]) => {
          const found: Record<string, string[]> = {};
          for (const name of names) {
            const el = document.createElement("div");
            el.dataset.anwynTone = "solid";
            document.querySelector("#stage")?.replaceChildren(el);
            found[name] = Object.entries(wanted).flatMap(([utility, [, property, value]]) => {
              el.className = `${name} u-${utility}`;
              el.style.transition = "none";
              return getComputedStyle(el).getPropertyValue(property) === value ? [] : [utility];
            });
          }
          return found;
        },
        [Object.keys(roots), utilities] as const,
      );
      assert.deepEqual(refused, roots);
      await page.close();
    });
  }
});

describe("a class sets a piece's own variables", () => {
  it("in light and in dark", async () => {
    const browser = await launch();
    const refused: string[] = [];
    for (const colorScheme of ["light", "dark"] as const) {
      const page = await browser.newPage({ colorScheme });
      for (const file of readdirSync(dist).filter((name) => name.endsWith(".css"))) {
        const css = readFileSync(join(dist, file), "utf8");
        // The first defaults of each stylesheet: whose they are, and what they are called.
        const found = /:where\(\.([\w-]+)[^{]*\)\{(--anwyn-[\w-]+):/.exec(css);
        if (!found) continue;
        const [, name, variable] = found;
        await page.setContent(
          `<style>${css}</style><style>@layer theme, base, components, utilities; @layer utilities { .set { ${variable}: 13px } }</style>` +
            `<div id="it" class="${name} set" data-anwyn-theme="auto"></div>`,
        );
        const value = await page.locator("#it").evaluate((el, v) => getComputedStyle(el).getPropertyValue(v), variable);
        if (value.trim() !== "13px") refused.push(`${colorScheme} ${file} ${variable}: ${value}`);
      }
      await page.close();
    }
    await browser.close();
    assert.deepEqual(refused, []);
  });
});
