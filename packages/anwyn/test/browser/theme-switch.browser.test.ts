import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const night = (page: Page, phase: string | null): Promise<unknown> =>
  page.waitForFunction((want) => document.documentElement.getAttribute("data-anwyn-night") === want, phase);

describe("the theme switch in a real browser", () => {
  let browser: Browser;
  let server: Awaited<ReturnType<typeof startServer>>;
  before(async () => {
    server = await startServer();
    browser = await launch({ frameLimit: true }); // view transitions don't advance without it
  });
  after(async () => {
    await browser.close();
    await server.close();
  });

  it("night falls and lifts, by mouse and by keyboard, and leaves nothing on the page", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "theme-switch");
    const knob = page.getByRole("switch", { name: "Dark mode" });
    await knob.hover();
    await knob.click();
    await night(page, "falls");
    await night(page, null);
    assert.equal(await knob.getAttribute("aria-checked"), "true");
    await knob.press("Space");
    await night(page, "lifts");
    await night(page, null);
    assert.equal(await knob.getAttribute("aria-checked"), "false");
    assert.equal(await page.evaluate(() => document.documentElement.getAttribute("style") ?? ""), "");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("turns back when pressed again halfway", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "theme-switch");
    const knob = page.getByRole("switch", { name: "Dark mode" });
    const box = await knob.boundingBox();
    assert.ok(box);
    const press = () => page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await press();
    await night(page, "falls");
    await page.waitForTimeout(250);
    assert.equal(await page.evaluate(() => document.documentElement.getAttribute("data-anwyn-night")), "falls");
    await press(); // the mouse itself: Playwright's click waits for the switch to be hittable
    await night(page, "lifts");
    await night(page, null);
    assert.equal(await knob.getAttribute("aria-checked"), "false");
    assert.equal(await page.locator("[data-anwyn-turning]").count(), 0);
    assert.equal(await page.evaluate(() => document.documentElement.getAttribute("style") ?? ""), "");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("works with a second switch on the page", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "theme-switch");
    await page.evaluate(() => {
      const knob = document.querySelector(".anwyn-theme");
      const other = knob?.cloneNode(true) as HTMLElement;
      other.style.left = "200px";
      knob?.after(other);
    });
    const knob = page.getByRole("switch", { name: "Dark mode" }).first();
    await knob.click();
    await night(page, "falls");
    await night(page, null);
    assert.equal(await page.locator("[data-anwyn-turning]").count(), 0);
    assert.deepEqual(errors(), []); // two of the same name, and the browser gives the whole thing up
    await page.close();
  });
});
