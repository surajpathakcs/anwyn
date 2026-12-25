import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Locator, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("sources in a real browser", () => {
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

  const open = async (props: Record<string, unknown> = {}, reducedMotion = false) => {
    const page = await browser.newPage({ viewport: { width: 700, height: 600 } });
    const errors = watchErrors(page);
    await openHarness(page, server.url, { reducedMotion });
    await mount(page, "sources", props);
    return { page, errors };
  };
  const chip = (page: Page, n: number): Locator => page.locator(".anwyn-sources-cite").nth(n);
  const panel = (page: Page): Locator => page.locator('.anwyn-sources-panel[data-anwyn-state="open"]');
  const none = (page: Page): Promise<void> =>
    eventually(async () => (await page.locator(".anwyn-sources-panel").count()) === 0, "every panel has gone");

  it("opens under a resting mouse, lets it cross over, and lights the row", async () => {
    const { page, errors } = await open();
    await chip(page, 0).hover();
    await panel(page).waitFor();
    assert.equal(await page.locator("li[data-anwyn-lit]").count(), 1);
    await panel(page).getByRole("link").hover();
    await page.waitForTimeout(350); // longer than it forgives a mouse that has left
    assert.equal(await panel(page).count(), 1);
    await page.mouse.move(5, 590);
    await none(page);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("goes through several by key without changing its size", async () => {
    const { page, errors } = await open();
    await chip(page, 0).focus();
    await page.keyboard.press("Tab"); // the first one's link
    await page.keyboard.press("Tab");
    await page.locator(".anwyn-sources-turn").waitFor();
    await page.waitForTimeout(300); // for it to have grown
    const size = await panel(page).boundingBox();
    await page.keyboard.press("ArrowRight");
    await panel(page).getByText("2 of 2").waitFor();
    assert.deepEqual(await panel(page).boundingBox(), size);
    await page.keyboard.press("Escape");
    await none(page);
    assert.equal(await chip(page, 1).evaluate((el) => el === document.activeElement), true);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("numbers again when the text grows before them, and copies without them", async () => {
    const { page } = await open();
    await page.getByRole("button", { name: "More" }).click();
    assert.deepEqual(await page.locator(".anwyn-sources-cite").allTextContents(), ["1", "2", "1, 2"]);
    const text = await page.evaluate(() => {
      const p = document.querySelector("[data-text]");
      if (p) getSelection()?.selectAllChildren(p);
      return getSelection()?.toString();
    });
    assert.equal(
      text?.trim(),
      "Your key waits outside. The last boat is in at 21:40, and the porch light stays on until you are here.",
    );
    await page.close();
  });

  it("keeps lines evenly apart, and its panel in a narrow window, right to left too", async () => {
    const { page } = await open({ width: 260, dir: "rtl", down: 330 }, true);
    await page.setViewportSize({ width: 320, height: 480 });
    const height = await page.locator("[data-text]").evaluate((el: HTMLElement) => el.offsetHeight);
    assert.equal(height % 24, 0);
    // No number stands alone at the start of a line.
    const lone = await page
      .locator(".anwyn-sources-mark")
      .evaluateAll((all) => all.filter((el) => el.getClientRects().length > 1).length);
    assert.equal(lone, 0);
    await chip(page, 1).scrollIntoViewIfNeeded();
    await chip(page, 1).click();
    const box = await panel(page).boundingBox();
    assert.ok(box && box.x >= 8 && box.x + box.width <= 312 && box.y >= 8 && box.y + box.height <= 472);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= 320), true);
    await page.close();
  });

  it("keeps the focus when its sources are taken away", async () => {
    const { page, errors } = await open();
    await chip(page, 0).focus();
    await page.evaluate(() => window.dispatchEvent(new Event("drop-sources")));
    await eventually(
      () => page.evaluate(() => document.activeElement?.className === "anwyn-sources-mark"),
      "the focus is where the number was",
    );
    await none(page);
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
