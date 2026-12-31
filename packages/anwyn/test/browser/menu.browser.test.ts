import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { launch, mount, openHarness, pause, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("menu in a real browser", () => {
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

  async function open(): Promise<{ page: Page; errors: () => string[] }> {
    const page = await browser.newPage({ viewport: { width: 800, height: 700 } });
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "menu", {});
    return { page, errors };
  }
  const chosen = (page: Page, text: string): Promise<unknown> =>
    page.waitForFunction((want) => document.querySelector("output")?.textContent === want, text);

  it("opens under its button and reaches a submenu with the mouse", async () => {
    const { page, errors } = await open();
    const button = page.getByRole("button", { name: "More" });
    await button.hover();
    await button.click();
    const menu = page.getByRole("menu", { name: "Photo" });
    const under = await button.boundingBox();
    await pause(page, 300);
    const box = await menu.boundingBox();
    assert.ok(under && box && box.y >= under.y + under.height && Math.abs(box.x - under.x) < 1);
    await page.getByRole("menuitem", { name: "Move to" }).hover();
    await page.getByRole("menuitem", { name: "Walks" }).hover();
    await page.getByRole("menuitem", { name: "Walks" }).click();
    await chosen(page, "walks");
    assert.equal(await page.locator(".anwyn-menu:popover-open").count(), 0);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("chooses with press, drag and release", async () => {
    const { page } = await open();
    await page.getByRole("button", { name: "More" }).hover();
    await page.mouse.down();
    await page.getByRole("menuitem", { name: "Delete" }).hover();
    await page.mouse.up();
    await chosen(page, "delete");
    await page.close();
  });

  it("opens at a right click, and Escape gives the focus back", async () => {
    const { page, errors } = await open();
    const area = page.locator(".anwyn-menu-area");
    await area.hover();
    await area.click({ button: "right" });
    await page.getByRole("menu", { name: "Area" }).waitFor();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await chosen(page, "rename");
    assert.equal(await area.evaluate((el) => el === document.activeElement), true);
    await page.keyboard.press("Shift+F10");
    await page.getByRole("menu", { name: "Area" }).waitFor();
    await page.keyboard.press("Escape");
    assert.equal(await area.evaluate((el) => el === document.activeElement), true);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("stays open while something else scrolls, and closes when the page does", async () => {
    const { page, errors } = await open();
    await page.evaluate(() => {
      const box = document.createElement("div");
      box.id = "elsewhere";
      box.style.cssText = "position: fixed; inset: auto 0 0 auto; width: 50px; height: 50px; overflow: auto";
      box.append(Object.assign(document.createElement("div"), { style: "height: 500px" }));
      document.body.append(box);
    });
    await page.getByRole("button", { name: "More" }).click();
    const list = page.getByRole("menu").first();
    await list.waitFor();
    await page.evaluate(() => document.querySelector("#elsewhere")?.scrollTo(0, 100));
    await pause(page, 300);
    assert.equal(await list.isVisible(), true);
    await page.evaluate(() => window.scrollBy(0, 40));
    await list.waitFor({ state: "hidden" });
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
