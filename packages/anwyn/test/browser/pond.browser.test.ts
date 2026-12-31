import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import {
  eventually,
  framesDuring,
  launch,
  mount,
  openHarness,
  pause,
  screenshotBytes,
  untilAsleep,
  watchErrors,
} from "./helpers";
import { startServer } from "./server";

const ROOT = "#stage .anwyn-pond";
const state = (page: Page): Promise<string | undefined> =>
  page
    .locator(ROOT)
    .first()
    .getAttribute("data-anwyn-state")
    .then((s) => s ?? undefined);

describe("pond in a real browser", () => {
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

  it("draws the picture under the water", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "pond", { src: "$photo:1", alt: "Fixture" });
    await eventually(async () => (await state(page)) === "ready", "it's ready");
    await pause(page, 1000);
    assert.ok((await screenshotBytes(page, ROOT)) > 20000);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("sleeps without ambient drops, wakes for a click and sleeps again", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "pond", { src: "$photo:1", alt: "Fixture", ambient: false });
    await page.waitForTimeout(4000);
    await untilAsleep(page);
    assert.equal(await framesDuring(page, 1000), 0);
    const box = await page.locator(ROOT).boundingBox();
    assert.ok(box);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    assert.ok((await framesDuring(page, 500)) > 0);
    // A stone's ring takes about 11 seconds to fall under the calm threshold with the spec's constants.
    await page.waitForTimeout(12000);
    await untilAsleep(page);
    assert.equal(await framesDuring(page, 1000), 0);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("stops while scrolled out of view, with ambient drops on", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "pond", { src: "$photo:1", alt: "Fixture" });
    await page.waitForTimeout(1000);
    await page.evaluate(() => window.scrollTo(0, 0));
    await untilAsleep(page);
    assert.equal(await framesDuring(page, 1000), 0);
    await page.close();
  });

  it("with reduced motion shows one frozen ring and runs nothing", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url, { reducedMotion: true });
    await mount(page, "pond", { src: "$photo:1", alt: "Fixture" });
    await eventually(async () => (await state(page)) === "still", "it's still");
    await untilAsleep(page);
    assert.equal(await framesDuring(page, 1000), 0);
    const withWater = await screenshotBytes(page, ROOT);
    await page.evaluate(() => {
      const canvas = document.querySelector<HTMLElement>("#stage .anwyn-pond-canvas");
      const img = document.querySelector<HTMLElement>("#stage .anwyn-pond-img");
      if (canvas) canvas.style.display = "none";
      if (img) img.style.opacity = "1";
    });
    const plain = await screenshotBytes(page, ROOT);
    assert.ok(Math.abs(withWater - plain) / plain > 0.01, `still ${withWater} bytes, plain ${plain} bytes`);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("uses the dark colours in a dark scheme", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url, { dark: true });
    await mount(page, "pond", { src: "$photo:1", alt: "Fixture" });
    const glint = await page
      .locator(ROOT)
      .evaluate((el) => getComputedStyle(el).getPropertyValue("--anwyn-pond-glint").trim());
    assert.equal(glint, "#dfeae6");
    await page.close();
  });

  it("survives a lost and restored context", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "pond", { src: "$photo:1", alt: "Fixture", ambient: false });
    await page.waitForTimeout(1000);
    await page.evaluate(() => {
      const canvas = document.querySelector<HTMLCanvasElement>("#stage .anwyn-pond-canvas");
      const handle = canvas?.getContext("webgl")?.getExtension("WEBGL_lose_context");
      if (!handle) throw new Error("no WEBGL_lose_context");
      handle.loseContext();
      // A lost context hands out no extensions, so the restore needs the handle taken before.
      setTimeout(() => {
        handle.restoreContext();
      }, 100);
    });
    await pause(page, 600);
    await page.evaluate(() => window.__anwyn.resetFrames());
    const box = await page.locator(ROOT).boundingBox();
    assert.ok(box);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    assert.ok((await framesDuring(page, 500)) > 0);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("works over content and stops after unmount", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "pond", { children: "$text:2" });
    await eventually(async () => (await state(page)) === "ready", "it's ready");
    await pause(page, 1000);
    await page.evaluate(() => {
      window.__anwyn.unmount();
    });
    assert.equal(await framesDuring(page, 500), 0);
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
