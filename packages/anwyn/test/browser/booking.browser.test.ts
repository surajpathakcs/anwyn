import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const settled = (page: Page): Promise<unknown> =>
  page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));
const day = (page: Page, date: string) => page.locator(`[data-anwyn-day="2097-03-${date}"]`);

describe("booking in a real browser", () => {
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

  const open = async (width?: number): Promise<Page> => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "booking", {}, width ? { width } : undefined);
    return page;
  };

  it("folds the month to the week, and books with the mouse", async () => {
    const page = await open();
    const errors = watchErrors(page);
    await day(page, "05").hover();
    await day(page, "05").click();
    await settled(page);
    await eventually(
      async () =>
        (await page
          .locator(".anwyn-book-fold:not(.anwyn-book-panel)")
          .evaluateAll((all) => all.filter((fold) => fold.getBoundingClientRect().height > 1).length)) === 1,
      "one week stays",
    );
    const time = page.getByRole("button", { name: "11:00" });
    await time.hover();
    await time.click();
    await settled(page);
    await page.getByRole("textbox", { name: "Name" }).fill("Ailsa");
    await page.getByRole("button", { name: "Confirm" }).hover();
    await page.getByRole("button", { name: "Confirm" }).click();
    await page.locator(".anwyn-book-tick").waitFor();
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("goes to a time and back with the keyboard", async () => {
    const page = await open();
    await day(page, "05").focus();
    await page.keyboard.press("Enter");
    await settled(page);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await settled(page);
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), "Change");
    await page.keyboard.press("Enter");
    await eventually(
      () => page.evaluate(() => document.activeElement?.classList.contains("anwyn-book-time") ?? false),
      "back on the time",
    );
    await page.close();
  });

  it("spills nothing at 280 px", async () => {
    const page = await open(280);
    await settled(page);
    const spill = await page
      .locator(".anwyn-book")
      .evaluate((el: HTMLElement) => [el.offsetWidth, el.scrollWidth - el.offsetWidth]);
    assert.equal(spill[0], 280);
    assert.ok(spill[1] <= 0);
    await page.close();
  });
});
