import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser } from "playwright-core";
import { framesDuring, launch, mount, openHarness, untilAsleep, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("command menu in a real browser", () => {
  let browser: Browser;
  let server: Awaited<ReturnType<typeof startServer>>;
  before(async () => {
    server = await startServer();
    browser = await launch({ frameLimit: true });
  });
  after(async () => {
    await browser.close();
    await server.close();
  });

  it("opens ready to type, keeps the highlight on the row in view, and chooses", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "command-menu");
    await page.keyboard.press("Control+k");
    await page.waitForSelector("dialog[open]");
    // Up from the first is the last, at the far end of the list.
    await page.keyboard.press("ArrowUp");
    await page.waitForFunction(() => {
      const row = document.querySelector('[aria-selected="true"]')?.getBoundingClientRect();
      const mark = document.querySelector(".anwyn-command-mark")?.getBoundingClientRect();
      const list = document.querySelector(".anwyn-command-list")?.getBoundingClientRect();
      if (!row || !mark || !list) return false;
      return Math.abs(row.top - mark.top) < 1 && row.height === mark.height && row.bottom <= list.bottom;
    });
    assert.equal(await page.locator('[aria-selected="true"]').textContent(), "Place 30");

    await page.keyboard.type("place 7");
    await page.waitForFunction(() => document.querySelectorAll('[role="option"]').length === 3);
    assert.equal(await page.locator('[aria-selected="true"]').textContent(), "Place 7"); // before 17 and 27
    await untilAsleep(page);
    assert.equal(await framesDuring(page, 300), 0);
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => !document.querySelector("dialog"));
    assert.equal(await page.title(), "Place 7");

    // By mouse: the row is highlighted before it's pressed, and the highlight mustn't be in the way.
    await page.keyboard.press("Control+k");
    const row = page.getByRole("option", { name: "Place 3", exact: true });
    await row.hover();
    await page.waitForFunction(() => document.querySelector('[aria-selected="true"]')?.textContent === "Place 3");
    await page.waitForTimeout(300);
    await row.click();
    await page.waitForFunction(() => !document.querySelector("dialog"));
    assert.equal(await page.title(), "Place 3");

    await page.keyboard.press("Control+k");
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !document.querySelector("dialog"));
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
