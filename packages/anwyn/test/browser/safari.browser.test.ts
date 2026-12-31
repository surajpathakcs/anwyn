// What Safari and a phone do otherwise, played by whichever browser is here. Not Safari itself.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, BrowserContextOptions, Page } from "playwright-core";
import { engine, eventually, launch, layKeyboard, mount, openHarness, pause, pressLikeSafari } from "./helpers";
import { startServer } from "./server";

describe("what Safari does otherwise", () => {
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

  async function open(name: string, options: BrowserContextOptions & { safari?: boolean } = {}): Promise<Page> {
    const { safari = true, ...context } = options;
    const page = await browser.newPage({ viewport: { width: 800, height: 700 }, ...context });
    page.setDefaultTimeout(15_000);
    if (safari) await pressLikeSafari(page);
    await openHarness(page, server.url, { reducedMotion: true });
    await mount(page, name);
    return page;
  }
  // A phone, as far as this browser can be one: Firefox has no such thing.
  const phone = { viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: engine !== "firefox" };
  const focused = (page: Page): Promise<string> => page.evaluate(() => document.activeElement?.textContent ?? "");

  for (const [name, button] of [
    ["dialog", "Leave"],
    ["command-menu", "Find"],
    ["bento", "Skye"],
  ]) {
    it(`${name}: closed, it gives the focus to the button that was clicked`, async () => {
      const page = await open(name);
      await page.getByRole("button", { name: button, exact: true }).click();
      await page.locator("dialog[open]").waitFor();
      await pause(page, 100);
      await page.keyboard.press("Escape");
      await page.locator("dialog[open]").waitFor({ state: "detached" });
      assert.equal(await focused(page), button);
      await page.close();
    });
  }

  for (const [name, button] of [
    ["menu", "More"],
    ["breadcrumbs", ""],
  ]) {
    it(`${name}: a click opens it, and doesn't close it again on its way up`, async () => {
      const page = await open(name, name === "breadcrumbs" ? { viewport: { width: 320, height: 700 } } : {});
      await (button ? page.getByRole("button", { name: button }) : page.locator(".anwyn-crumbs-dots")).click();
      await pause(page, 200);
      assert.equal(await page.locator('[role="menu"]:popover-open').count(), 1);
      await page.close();
    });
  }

  it("date picker: a date can still be typed once its field has been clicked", async () => {
    const page = await open("date-picker");
    const field = page.getByRole("textbox", { name: "Sailing" });
    await field.click();
    await pause(page, 200);
    assert.ok(await field.evaluate((el) => el === document.activeElement));
    await page.close();
  });

  it("a phone's keyboard never lies over the list", async () => {
    for (const [name, field, list, keyboard] of [
      ["combobox", '[role="combobox"]', ".anwyn-combobox-pop", 330],
      ["phone-field", ".anwyn-phone-country", ".anwyn-phone-panel", 330],
      ["command-menu", "text=Find", ".anwyn-command-panel", 330],
    ] as const) {
      const page = await open(name, { ...phone, safari: false });
      await page.locator(field).first().tap();
      await page.locator(list).waitFor();
      await layKeyboard(page, keyboard);
      await eventually(
        () => page.locator(list).evaluate((el, end) => el.getBoundingClientRect().bottom <= end, 700 - keyboard),
        `${name} above the keyboard`,
      );
      const box = await page.locator(list).boundingBox();
      assert.ok(box && box.y >= 0 && box.height > 90, `${name}: ${JSON.stringify(box)}`);
      await page.close();
    }
  });

  it("an iPhone gets keys with a minus where a number may be below nothing", async () => {
    const page = await open("fields", { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)" });
    const keys = (name: string): Promise<string | null> =>
      page.getByRole("spinbutton", { name }).getAttribute("inputmode");
    assert.deepEqual([await keys("Guests"), await keys("Nights")], ["decimal", "text"]);
    await page.close();
  });

  // Firefox has no way to be without a mouse here.
  for (const [name, hidden, still] of [
    ["flow", ".anwyn-flow-cross", '[data-anwyn-flow-step="Ask"]'],
    ["notifications", ".anwyn-notifications-remove", "[data-id]:not([data-removed])"],
  ])
    it(`${name}: a finger can't press a cross it can't see`, { skip: engine === "firefox" }, async () => {
      const page = await open(name, phone);
      const cross = page.locator(hidden).first();
      await cross.scrollIntoViewIfNeeded();
      await pause(page, 200);
      const under = (): Promise<boolean> =>
        cross.evaluate((el) => {
          const { left, top, width, height } = el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(left + width / 2, top + height / 2));
        });
      const row = page.locator(still).first();
      assert.equal(await cross.evaluate((el) => getComputedStyle(el).opacity), "0");
      assert.equal(await under(), false);
      await row.focus();
      assert.equal(await under(), true, "once it's shown, it can be");
      await page.close();
    });
});
