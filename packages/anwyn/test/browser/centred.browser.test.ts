// A page often centres a column that is only as wide as what's in it asks for, as a new Next.js page does. A piece that
// measures itself, or whose contents fill it, asks for nothing there and would be 0 px wide.
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Browser } from "playwright-core";
import { launch, mount, openHarness } from "./helpers";
import { startServer } from "./server";

/** The name it's mounted by, and its root. */
const PIECES: [name: string, root: string][] = [
  ["bento", ".anwyn-bento-room"],
  ["carousel", ".anwyn-carousel"],
  ["compare", ".anwyn-compare"],
  ["data-grid", ".anwyn-grid"],
  ["data-table", ".anwyn-data-table"],
  ["embed", ".anwyn-embed"],
  ["event-calendar", ".anwyn-cal"],
  ["frames", ".anwyn-frames"],
  ["gallery", ".anwyn-gallery"],
  ["glass-carousel", ".anwyn-glass"],
  ["lightbox", ".anwyn-lightbox:not([data-anwyn-own])"],
  ["liquid", ".anwyn-liquid"],
  ["marquee", ".anwyn-marquee"],
  ["navbar", ".anwyn-navbar"],
  ["panels", ".anwyn-panels"],
  ["progress", ".anwyn-steps"],
  ["scene", ".anwyn-scene"],
  ["sundial", ".anwyn-sundial"],
  ["table", ".anwyn-table"],
  ["sheet-import", ".anwyn-sheet-import"],
  ["timeline", ".anwyn-timeline"],
  ["tree", ".anwyn-tree"],
  ["video", ".anwyn-video"],
];
/** What these need to be mounted with. The others have their own. */
const PROPS: Record<string, Record<string, unknown>> = {
  "data-table": { count: 20 },
  liquid: { text: "Still water" },
  timeline: { items: [1, 2, 3].map((n) => ({ id: `e${n}`, year: `${2020 + n}`, title: `Event ${n}` })) },
};

describe("in a centred column as wide as its contents", { concurrency: 2 }, () => {
  let browser: Browser;
  let server: Awaited<ReturnType<typeof startServer>>;
  before(async () => {
    server = await startServer();
    browser = await launch();
  });
  after(async () => {
    await browser.close();
    await server.close();
  });

  for (const [name, root] of PIECES) {
    it(`${name} asks for its width, and never for more than there is`, async () => {
      const page = await browser.newPage({ viewport: { width: 1000, height: 800 } });
      page.setDefaultTimeout(20_000);
      await openHarness(page, server.url);
      await mount(page, name, PROPS[name]);
      await page.locator(root).first().waitFor({ state: "attached" });
      for (const width of [1000, 360]) {
        await page.setViewportSize({ width, height: 800 });
        // A copy, so that the stage around the piece has no say.
        const wide = await page
          .locator(root)
          .first()
          .evaluate((el) => {
            const body = document.createElement("div");
            body.style.cssText = "position: absolute; inset: 0 0 auto; display: flex; flex-direction: column";
            const main = document.createElement("div");
            main.style.cssText = "margin-inline: auto; padding: 16px";
            const copy = el.cloneNode(true) as HTMLElement;
            copy.style.width = "";
            main.append(copy);
            body.append(main);
            document.body.append(body);
            const { offsetWidth } = copy;
            body.remove();
            return offsetWidth;
          });
        assert.ok(wide >= 180 && wide <= width - 32, `${wide} px in a page of ${width}`);
      }
      await page.close();
    });
  }
});
