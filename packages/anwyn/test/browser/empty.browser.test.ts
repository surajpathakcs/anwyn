import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser } from "playwright-core";
import { launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("empty in a real browser", () => {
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

  it("changes its words where it stands, and keeps the focus on the way out", async () => {
    const page = await browser.newPage({ viewport: { width: 320, height: 640 }, hasTouch: true });
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await page.evaluate(() => (document.documentElement.dir = "rtl"));
    await mount(page, "empty", {}, { width: 320 });
    const button = page.getByRole("button", { name: "Look for a loft" });
    await button.focus();
    await page.keyboard.press("Enter");
    await page.getByText("Nothing for “loft”").waitFor();
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), "Look for a loft");
    assert.ok((await button.evaluate((el) => el.getBoundingClientRect().height)) >= 44);
    assert.ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= 320);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("is still under reduced motion", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url, { reducedMotion: true });
    await mount(page, "empty");
    assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
    await page.close();
  });
});
