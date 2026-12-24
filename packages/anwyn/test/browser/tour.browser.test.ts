import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, untilAsleep, watchErrors } from "./helpers";
import { startServer } from "./server";

/** True once the light is 8 px bigger than the thing, all round. */
const lit = (page: Page, id: string) =>
  page.evaluate((target) => {
    const thing = document.getElementById(target)?.getBoundingClientRect();
    const light = document.querySelector(".anwyn-tour-light")?.getBoundingClientRect();
    if (!thing || !light) return false;
    const off = [light.left - thing.left + 8, light.top - thing.top + 8, light.width - thing.width - 16];
    return off.every((value) => Math.abs(value) < 1);
  }, id);

/** True if the card is whole in the window. */
const whole = (page: Page) =>
  page.locator(".anwyn-tour-card").evaluate((el) => {
    const box = el.getBoundingClientRect();
    return box.left >= 0 && box.top >= 0 && box.right <= innerWidth && box.bottom <= innerHeight;
  });

describe("tour in a real browser", () => {
  let browser: Browser;
  let server: Awaited<ReturnType<typeof startServer>>;
  before(async () => {
    server = await startServer();
    // With no limit on frames, dimming the whole window starves the light that moves through it.
    browser = await launch({ frameLimit: true });
  });
  after(async () => {
    await browser.close();
    await server.close();
  });

  const start = async (page: Page, reducedMotion = false): Promise<void> => {
    await openHarness(page, server.url, { reducedMotion });
    await mount(page, "tour");
    await page.getByRole("button", { name: "Show me round" }).click();
  };

  it("goes from thing to thing, lets one be pressed, scrolls, and ends where it began", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await start(page);
    await eventually(() => lit(page, "tour-search"), "the first thing");
    assert.ok(await whole(page));
    await untilAsleep(page);
    await page.getByRole("button", { name: "Next" }).click();
    await eventually(() => lit(page, "tour-add"), "the second");
    await page.keyboard.press("Shift+Tab");
    await page.locator("#tour-add").click();
    await eventually(() => lit(page, "tour-far"), "scrolled to the third");
    assert.ok(await whole(page));
    await page.mouse.wheel(0, -40);
    await eventually(() => lit(page, "tour-far"), "it follows a scroll");
    await page.keyboard.press("ArrowRight");
    await page.getByRole("button", { name: "Done" }).click();
    await eventually(async () => (await page.locator(".anwyn-tour").count()) === 0, "it leaves");
    assert.equal(await page.locator("[data-ended]").textContent(), "done");
    assert.equal(await page.evaluate(() => document.activeElement?.id), "tour-start");
    assert.equal(await page.locator("[inert]").count(), 0);
    await untilAsleep(page);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("stands at the lower edge on a phone, and Escape leaves with motion reduced", async () => {
    const page = await browser.newPage({ viewport: { width: 320, height: 600 } });
    await start(page, true);
    await eventually(() => lit(page, "tour-search"), "the first thing");
    assert.ok(await whole(page));
    const box = await page.locator(".anwyn-tour-card").boundingBox();
    assert.ok(box);
    assert.ok(Math.abs(box.y + box.height - 588) < 2, "at the lower edge");
    await page.keyboard.press("Escape");
    await eventually(async () => (await page.locator(".anwyn-tour").count()) === 0, "it leaves");
    assert.equal(await page.locator("[data-ended]").textContent(), "left");
    await page.close();
  });
});
