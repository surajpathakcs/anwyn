import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { framesDuring, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const size = (page: Page): Promise<string> =>
  page.locator(".anwyn-button").evaluate((el: HTMLElement) => `${el.offsetWidth}x${el.offsetHeight}`);
const running = (page: Page): Promise<number> =>
  page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);

describe("button in a real browser", () => {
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

  it("keeps its size in every status, and rests once the result has shown", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    const sizes = new Set<string>();
    for (const status of ["idle", "busy", "done", "failed"]) {
      await mount(page, "button", { status, children: "Save changes" });
      sizes.add(await size(page));
      const mark = page.locator(".anwyn-button-mark");
      await page.waitForFunction(
        ([s]) => {
          const el = document.querySelector(".anwyn-button-mark");
          return el !== null && getComputedStyle(el).opacity === (s === "idle" ? "0" : "1");
        },
        [status],
      );
      assert.equal(await mark.count(), 1);
    }
    assert.equal(sizes.size, 1);
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));
    assert.equal(await framesDuring(page, 300), 0);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("nothing moves with reduced motion", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url, { reducedMotion: true });
    await mount(page, "button", { status: "busy", children: "Save changes" });
    assert.equal(await running(page), 0);
    assert.equal(await page.locator(".anwyn-button-mark").evaluate((el) => getComputedStyle(el).opacity), "1");
    await page.close();
  });

  it("turns light in the dark", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url, { dark: true });
    await mount(page, "button", { children: "Save changes" });
    assert.equal(await page.locator(".anwyn-button").evaluate((el) => getComputedStyle(el).color), "rgb(27, 26, 23)");
    await page.close();
  });
});
