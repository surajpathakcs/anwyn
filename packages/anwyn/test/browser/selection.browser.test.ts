import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Locator, Page } from "playwright-core";
import { launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const tile = (page: Page, n: number): Locator => page.locator(".anwyn-selection-grid > label").nth(n - 1);
const still = (page: Page): Promise<unknown> =>
  page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));

describe("selection in a real browser", () => {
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

  it("a copy flies from the tile and lands on the pile", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "selection");
    await tile(page, 2).hover();
    await tile(page, 2).click();
    await page.getByRole("toolbar", { name: "1 selected" }).waitFor();
    await still(page);
    const off = await page.evaluate(() => {
      const middle = (selector: string): number[] => {
        const box = document.querySelector(selector)?.getBoundingClientRect();
        return box ? [box.x + box.width / 2, box.y + box.height / 2] : [NaN, NaN];
      };
      const card = middle(".anwyn-selection-card");
      return middle(".anwyn-selection-pile").map((at, i) => Math.abs(at - card[i]));
    });
    assert.ok(Math.max(...off) < 1, `the card is ${off.join()} from the pile`);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("shift-click picks a run, and an action gets it", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "selection");
    await tile(page, 2).hover();
    await tile(page, 2).click();
    await tile(page, 4).hover();
    await tile(page, 4).click({ modifiers: ["Shift"] });
    assert.equal(await page.getByRole("checkbox", { checked: true }).count(), 3);
    const share = page.getByRole("button", { name: "Share" });
    await share.hover();
    await share.click();
    assert.equal(await page.title(), "Photo 2,Photo 3,Photo 4");
    await page.close();
  });

  it("works from the keyboard, and closes the gap after a delete", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "selection");
    await page.getByRole("checkbox", { name: "Photo 1" }).focus();
    await page.keyboard.press("Space");
    await page.keyboard.press("Control+a");
    assert.equal(await page.getByRole("checkbox", { checked: true }).count(), 8);
    await page.keyboard.press("Escape");
    assert.equal(await page.getByRole("checkbox", { checked: true }).count(), 0);
    await page.keyboard.press("Space");
    const remove = page.getByRole("button", { name: "Delete" });
    await page.getByRole("button", { name: "Share" }).focus();
    await page.keyboard.press("ArrowRight");
    assert.ok(await remove.evaluate((el) => el === document.activeElement));
    await page.keyboard.press("Enter");
    assert.equal(await page.getByRole("checkbox").count(), 7);
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("aria-label")), "Photo 2");
    await still(page);
    assert.equal(await page.locator(".anwyn-selection-leaving > *").count(), 0);
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
