import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, untilAsleep, watchErrors } from "./helpers";
import { startServer } from "./server";

/** The floating picture as it looks now, and whether all of it is in the window. */
const card = (page: Page) =>
  page.locator(".anwyn-peek-card").evaluate((el: HTMLElement) => {
    const box = el.getBoundingClientRect();
    const strip = el.firstElementChild?.getBoundingClientRect();
    return {
      shown: getComputedStyle(el).opacity,
      left: box.left,
      right: box.right,
      width: el.offsetWidth,
      height: el.offsetHeight,
      slid: box.top - (strip?.top ?? 0),
      whole: box.left >= 0 && box.top >= 0 && box.right <= innerWidth && box.bottom <= innerHeight,
    };
  });

describe("peek in a real browser", () => {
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

  it("comes to the mouse, slides to the next picture, and rests", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "peek");
    await page.getByRole("link", { name: /Harbour/ }).hover({ position: { x: 40, y: 20 } });
    await eventually(async () => (await card(page)).shown === "1", "it opens");
    const first = await card(page);
    assert.ok(first.whole);
    assert.ok(Math.abs(first.height - first.width * 1.25) <= 1, `the first shape: ${first.height}`);
    await page.getByRole("link", { name: /Hill/ }).hover({ position: { x: 40, y: 20 } });
    await eventually(async () => Math.abs((await card(page)).height - first.width * 0.75) <= 1, "the next shape");
    await eventually(async () => Math.abs((await card(page)).slid - first.height) <= 1, "the strip slides");
    await untilAsleep(page);
    await page.mouse.move(470, 5);
    await eventually(async () => !(await page.locator(".anwyn-peek-frame").isVisible()), "it leaves");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("stays whole in the window at its edge, and folds for a row without a picture", async () => {
    const page = await browser.newPage({ viewport: { width: 700, height: 420 } });
    await openHarness(page, server.url);
    await mount(page, "peek", {}, { width: 700 });
    const row = page.getByRole("link", { name: /Hill/ });
    await row.scrollIntoViewIfNeeded();
    const box = await row.boundingBox();
    assert.ok(box);
    await page.mouse.move(box.x + box.width - 4, box.y + box.height - 4);
    await eventually(async () => (await card(page)).shown === "1", "it opens");
    await untilAsleep(page);
    const at = await card(page);
    assert.ok(at.whole);
    assert.ok(at.right < box.x + box.width - 4, "it went to the other side");
    await page.getByRole("link", { name: /Letters/ }).hover();
    await eventually(async () => (await card(page)).shown === "0" || !(await card(page)).height, "it folds");
    await page.close();
  });

  it("shows by the row's end for the keyboard, and as thumbs when narrow", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "peek");
    await page.keyboard.press("Tab");
    await eventually(async () => (await card(page)).shown === "1", "focus shows it");
    const row = await page.getByRole("link", { name: /Harbour/ }).boundingBox();
    assert.ok(row);
    await eventually(async () => Math.abs((await card(page)).right - row.x - row.width) < 2, "at the row's end");
    await page.keyboard.press("Escape");
    await eventually(async () => !(await page.locator(".anwyn-peek-frame").isVisible()), "Escape");
    await page.setViewportSize({ width: 360, height: 640 });
    await eventually(async () => page.locator(".anwyn-peek-thumb img").first().isVisible(), "thumbs");
    await page.close();
  });
});
