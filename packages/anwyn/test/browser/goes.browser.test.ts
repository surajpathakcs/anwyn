// A button that goes away when it's pressed: the keyboard is never left at the top of the page.
import assert from "node:assert/strict";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness } from "./helpers";
import { startServer } from "./server";

describe("a button that goes when it's pressed", () => {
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
  const open = async (name: string, props = {}): Promise<Page> => {
    const page = await browser.newPage({ viewport: { width: 1000, height: 800 } });
    page.setDefaultTimeout(15_000);
    await openHarness(page, server.url, { reducedMotion: true });
    await mount(page, name, props, { width: 900 });
    return page;
  };
  const isOn = (page: Page, selector: string): Promise<void> =>
    eventually(
      () => page.evaluate((what) => document.activeElement?.matches(what) ?? false, selector),
      `the focus is on ${selector}`,
    );

  it("a line's cross in a flow gives it to the step the line came from", async () => {
    const page = await open("flow");
    await page.getByRole("button", { name: "Remove the line from Check to Pay" }).press("Enter");
    await isOn(page, '[data-anwyn-flow-step="Check"]');
    await page.close();
  });

  it("an import that leaves some rows behind gives it to the title", async () => {
    const page = await open("sheet-import");
    await page.locator("input[type=file]").setInputFiles(join(import.meta.dirname, "guests.xlsx"));
    await page.getByRole("button", { name: "Check the rows" }).press("Enter");
    await page.getByRole("button", { name: "Import the one that is right" }).press("Enter");
    await page.getByRole("status").filter({ hasText: "imported" }).waitFor();
    await isOn(page, ".anwyn-sheet-import-title");
    await page.close();
  });

  it("the last page of an import keeps it on the arrow", async () => {
    const page = await open("sheet-import");
    const lines = Array.from({ length: 40 }, (_, i) => `Guest ${String(i)},g${String(i)}@example.com`);
    await page.locator("input[type=file]").setInputFiles({
      name: "forty.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(`Name,Email\n${lines.join("\n")}`),
    });
    await page.getByRole("button", { name: "Check the rows" }).press("Enter");
    const on = page.locator(".anwyn-sheet-import-pages > button").last();
    await on.press("Enter");
    await page.getByRole("textbox", { name: "Name, row 41" }).waitFor();
    await isOn(page, ".anwyn-sheet-import-pages > button:last-child");
    await on.press("Enter");
    assert.equal(await page.getByRole("textbox", { name: "Name, row 41" }).count(), 1, "there's no page after it");
    await page.close();
  });

  it("a message gives it to the next one, and the last to where it came from", async () => {
    const page = await open("toast");
    const say = page.getByRole("button", { name: "Say" });
    await say.press("Enter");
    await page.keyboard.press("Enter");
    const crosses = page.locator(".anwyn-toast:not([data-leaving]) .anwyn-toast-close");
    await eventually(async () => (await crosses.count()) === 2, "two messages");
    await crosses.first().press("Enter");
    await isOn(page, ".anwyn-toast:not([data-leaving]) .anwyn-toast-close");
    await page.keyboard.press("Enter");
    await eventually(async () => (await page.locator(".anwyn-toast").count()) === 0, "none are left");
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), "Say");
    await page.close();
  });

  it("the rest of a row of faces keeps it in the row", async () => {
    const page = await open("avatar", { grows: true });
    await page.locator(".anwyn-avatar-more").press("Enter");
    await page.locator(".anwyn-avatar-more").waitFor({ state: "detached" });
    await isOn(page, ".anwyn-avatar-group");
    await page.close();
  });

  it("a film tried again keeps it in the player", async () => {
    const page = await open("video", { src: "/none.mp4", opens: "inline" });
    await page.getByRole("button", { name: /^Play Colours/ }).press("Enter");
    await page.getByRole("button", { name: "Try again" }).press("Enter");
    await isOn(page, ".anwyn-video-frame, .anwyn-video-frame *");
    await page.close();
  });
});
