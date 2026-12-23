import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { framesDuring, launch, mount, openHarness, untilAsleep, watchErrors } from "./helpers";
import { startServer } from "./server";

const press = async (page: Page, name: string): Promise<void> => {
  const button = page.getByRole("button", { name, exact: true });
  await button.hover();
  await button.click();
};
/** How much of the track is filled, 0 to 1. */
const filled = (page: Page): Promise<number> =>
  page
    .locator(".anwyn-progress-fill")
    .evaluate(
      (el) => el.getBoundingClientRect().width / (el.parentElement?.getBoundingClientRect().width ?? Number.NaN),
    );

describe("progress in a real browser", () => {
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

  it("breathes, becomes the bar, closes into a tick and sleeps", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "progress");
    const fill = await page.locator(".anwyn-progress-fill").elementHandle();
    const before = await fill?.getAttribute("style");
    await page.waitForFunction(([el, was]) => el?.getAttribute("style") !== was, [fill, before] as const);
    await press(page, "Forty");
    await untilAsleep(page);
    assert.ok(Math.abs((await filled(page)) - 0.4) < 0.01);
    await press(page, "Finish");
    await page.locator('.anwyn-progress[data-anwyn-state="done"]').waitFor();
    await untilAsleep(page);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("goes back to a finished step by mouse and by keys, keeping the focus", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "progress");
    const current = page.locator('[aria-current="step"]');
    await press(page, "Next");
    await press(page, "Next");
    await press(page, "Room, Done");
    assert.match((await current.textContent()) ?? "", /Room/);
    assert.equal(await current.evaluate((el) => el === document.activeElement), true);
    await page.getByRole("button", { name: "Dates, Done" }).focus();
    await page.keyboard.press("Enter");
    assert.match((await current.textContent()) ?? "", /Dates/);
    await page.close();
  });

  it("stands still with reduced motion", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url, { reducedMotion: true });
    await mount(page, "progress");
    assert.equal(await framesDuring(page, 300), 0);
    await press(page, "Forty");
    assert.ok(Math.abs((await filled(page)) - 0.4) < 0.01);
    await page.close();
  });
});
