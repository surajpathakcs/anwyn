import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("reading line in a real browser", () => {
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

  it("once stepped aside, its links take no focus", async () => {
    const page = await browser.newPage();
    await page.setViewportSize({ width: 1440, height: 800 });
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "reading-line");
    const takesFocus = () =>
      page.evaluate(() => {
        const link = document.querySelector<HTMLElement>(".anwyn-rl-link");
        link?.focus({ preventScroll: true });
        const took = document.activeElement === link;
        link?.blur();
        return took;
      });
    await eventually(takesFocus, "a link that takes focus");
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForSelector(".anwyn-rl-away", { state: "attached" });
    await eventually(async () => !(await takesFocus()), "a hidden link that takes no focus");
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
