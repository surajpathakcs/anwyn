import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser } from "playwright-core";
import { launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("navbar in a real browser", () => {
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

  const open = async (width: number) => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "navbar", {}, { width });
    return { page, errors };
  };

  it("one sheet follows the mouse and takes each panel's size", async () => {
    const { page, errors } = await open(900);
    const sheet = () =>
      page.locator(".anwyn-navbar-nav").evaluate((nav: HTMLElement) => {
        const px = (name: string) => parseFloat(nav.style.getPropertyValue(`--anwyn-navbar-sheet-${name}`));
        return (nav.closest("header")?.clientWidth ?? 0) - px("left") - px("right");
      });
    await page.getByRole("button", { name: "Rooms" }).hover();
    await page.getByRole("link", { name: "loft" }).waitFor();
    const wide = await sheet();
    await page.getByRole("button", { name: "Island" }).hover();
    await page.getByRole("link", { name: "quiraing" }).waitFor();
    assert.ok((await sheet()) < wide);
    // Down across the gap and onto the panel: still open.
    await page.getByRole("link", { name: "quiraing" }).hover();
    await page.waitForTimeout(300);
    assert.equal(await page.getByRole("button", { name: "Island" }).getAttribute("aria-expanded"), "true");
    await page.mouse.move(5, 590);
    await page.waitForSelector(".anwyn-navbar-nav:not([data-anwyn-open])");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("Tab goes from a button into its panel and on", async () => {
    const { page } = await open(900);
    await page.getByRole("button", { name: "Rooms" }).focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), "loft");
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), "Island");
    await page.close();
  });

  it("narrow: the menu fills the screen, keeps the focus, and Escape closes it", async () => {
    const { page, errors } = await open(360);
    const toggle = page.getByRole("button", { name: "Open menu" });
    await toggle.hover();
    await toggle.click();
    await page.getByRole("link", { name: "Journal" }).waitFor();
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press("Tab");
      assert.ok(await page.evaluate(() => document.activeElement?.closest("header") !== null));
    }
    await page.keyboard.press("Escape");
    assert.equal(await toggle.getAttribute("aria-expanded"), "false");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("becomes the phone menu when its entries don't fit, and the bar again when they do", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await page.setViewportSize({ width: 1600, height: 700 });
    await mount(page, "navbar", { more: 6 }, { width: 900 });
    const menu = page.getByRole("button", { name: "Open menu" });
    await menu.waitFor();
    assert.ok(await page.locator(".anwyn-navbar-row").evaluate((el) => el.scrollWidth <= el.clientWidth));
    await page.locator("#stage").evaluate((el) => (el.style.width = "1500px"));
    await menu.waitFor({ state: "hidden" });
    assert.ok(await page.locator(".anwyn-navbar-nav").isVisible());
    await page.close();
  });
});
