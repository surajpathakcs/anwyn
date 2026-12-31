import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, pause, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("tooltip in a real browser", () => {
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
    const page = await browser.newPage({ viewport: { width: 700, height: 600 } });
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "tooltip", {});
    return { page, errors };
  }

  it("sits centred above its button, and travels to the next", async () => {
    const { page, errors } = await open();
    const tip = page.locator(".anwyn-tooltip:popover-open");
    const centred = async (name: string): Promise<void> => {
      await pause(page, 400);
      const button = await page.getByRole("button", { name, exact: true }).boundingBox();
      const pill = await tip.boundingBox();
      assert.ok(button && pill && pill.y + pill.height <= button.y - 7);
      assert.ok(Math.abs(pill.x + pill.width / 2 - button.x - button.width / 2) < 1);
      assert.equal(await tip.count(), 1);
    };
    await page.getByRole("button", { name: "B", exact: true }).hover();
    await tip.waitFor();
    await centred("B");
    await page.getByRole("button", { name: "I", exact: true }).hover();
    await centred("I");
    await page.mouse.move(5, 5);
    await eventually(async () => (await tip.count()) === 0, "it's gone");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("shows on Tab at once, goes on Escape, and stays away after a click", async () => {
    const { page } = await open();
    const tip = page.locator(".anwyn-tooltip:popover-open");
    await page.keyboard.press("Tab");
    await tip.waitFor();
    await page.keyboard.press("Escape");
    await tip.waitFor({ state: "detached" });
    await page.getByRole("button", { name: "I", exact: true }).hover();
    await page.getByRole("button", { name: "I", exact: true }).click();
    await page.waitForTimeout(600);
    assert.equal(await tip.count(), 0);
    await page.close();
  });

  it("lets the mouse go from the words into the card", async () => {
    const { page, errors } = await open();
    const card = page.locator(".anwyn-preview:popover-open");
    await page.getByRole("link", { name: "the castle" }).hover();
    await card.waitFor();
    await page.waitForTimeout(300);
    await card.hover();
    await page.waitForTimeout(400);
    assert.equal(await card.count(), 1);
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
