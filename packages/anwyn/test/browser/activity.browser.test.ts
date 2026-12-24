import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const day = (page: Page, date: string) => page.locator(`[data-anwyn-day="${date}"]`);
const state = (page: Page) => page.locator(".anwyn-activity").getAttribute("data-anwyn-state");
const tip = (page: Page) => page.locator(".anwyn-activity-tip").textContent();

describe("activity in a real browser", () => {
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

  const open = async (width: number, options: Parameters<typeof openHarness>[2] = {}): Promise<Page> => {
    const page = await browser.newPage();
    await openHarness(page, server.url, options);
    await mount(page, "activity", {}, { width });
    await page.locator(".anwyn-activity").scrollIntoViewIfNeeded();
    return page;
  };

  it("comes in, starts at the latest day and answers the mouse and the keys", async () => {
    const page = await open(640);
    const errors = watchErrors(page);
    await eventually(async () => (await state(page)) === "ready", "the tide is in");
    await day(page, "2026-12-30").hover();
    await eventually(async () => (await tip(page)) === "3 walks 2026-12-30", "the label");
    await day(page, "2026-12-23").hover();
    await eventually(async () => (await tip(page)) === "1 walks 2026-12-23", "the label moved");
    await day(page, "2026-12-31").focus();
    await page.keyboard.press("ArrowLeft");
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("data-anwyn-day")), "2026-12-24");
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("[data-anwyn-on]").count(), 0);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("shows whole months at 320 px, with a way back", async () => {
    const page = await open(320);
    const root = page.locator(".anwyn-activity");
    assert.equal(await root.getAttribute("data-anwyn-narrow"), "");
    assert.ok((await root.evaluate((el) => el.scrollWidth - el.clientWidth)) <= 0);
    const scrolled = () => page.locator(".anwyn-activity-scroll").evaluate((el) => el.scrollLeft);
    const before = await scrolled();
    const earlier = page.getByRole("button", { name: "Earlier" });
    await earlier.hover();
    await earlier.click();
    assert.ok((await scrolled()) < before);
    await page.close();
  });

  it("is still with reduced motion, and takes the dark shades", async () => {
    const page = await open(640, { reducedMotion: true, dark: true });
    assert.equal(await state(page), "still");
    const darkest = await day(page, "2026-12-31").evaluate((el) => getComputedStyle(el, "::before").backgroundColor);
    assert.equal(darkest, "rgb(143, 191, 156)");
    await page.close();
  });
});
