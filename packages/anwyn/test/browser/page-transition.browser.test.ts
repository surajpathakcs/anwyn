import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser } from "playwright-core";
import { launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("page transition in a real browser", () => {
  let browser: Browser;
  let server: Awaited<ReturnType<typeof startServer>>;
  before(async () => {
    server = await startServer();
    browser = await launch({ frameLimit: true });
  });
  after(async () => {
    await browser.close();
    await server.close();
  });

  for (const kind of ["rise", "bend", "cover"]) {
    it(`${kind}: animates to the new page and tidies up`, async () => {
      const page = await browser.newPage();
      const errors = watchErrors(page);
      await openHarness(page, server.url);
      await mount(page, "page-transition", { kind });
      await page.locator("#stage a").click();
      await page.waitForFunction(() => document.getAnimations().length > 0);
      await page.waitForFunction(
        () =>
          document.querySelector("#stage h1")?.textContent === "/two" &&
          !document.querySelector(".anwyn-page-cover") &&
          document.documentElement.dataset.anwynPage === undefined &&
          document.getAnimations().length === 0,
      );
      assert.deepEqual(errors(), []);
      await page.close();
    });
  }

  it("the scribble leaves no gap on any shape of screen", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "page-transition", { kind: "scribble" });
    await page.locator("#stage a").click();
    await page.waitForSelector(".anwyn-page-cover path");
    const gaps = await page.evaluate(() => {
      const path = document.querySelector<SVGPathElement>(".anwyn-page-cover path");
      if (!path) return ["no path"];
      path.style.animation = "none";
      path.style.strokeDasharray = "none";
      const found: string[] = [];
      for (let x = 0; x <= 160; x += 2)
        for (let y = 0; y <= 100; y += 2) if (!path.isPointInStroke(new DOMPoint(x, y))) found.push(`${x},${y}`);
      return found;
    });
    assert.deepEqual(gaps, []);
    await page.close();
  });
});
