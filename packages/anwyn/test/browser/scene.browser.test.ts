import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const untilState = async (page: Page, state: string): Promise<void> => {
  await page.locator(`.anwyn-scene[data-anwyn-state="${state}"]`).waitFor({ timeout: 10_000 });
};

describe("scene in a real browser", () => {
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

  it("wakes when it comes into view", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "scene");
    await untilState(page, "awake");
    await page.getByRole("button", { name: "Pause" }).click();
    await page.getByRole("button", { name: "Play" }).waitFor();
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("lays the page on the photo's screen, where it can be pressed", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "scene", { live: true });
    await untilState(page, "awake");
    const root = await page.locator(".anwyn-scene").boundingBox();
    const button = await page.getByRole("button").boundingBox();
    assert.ok(root && button);
    const scale = root.width / 400;
    // The box around the four corners: from 90, 60 to 300, 200.
    assert.ok(Math.abs(button.x - root.x - 90 * scale) < 2);
    assert.ok(Math.abs(button.y - root.y - 60 * scale) < 2);
    assert.ok(Math.abs(button.width - 210 * scale) < 3);
    assert.ok(Math.abs(button.height - 140 * scale) < 3);
    await page.mouse.click(root.x + 280 * scale, root.y + 190 * scale);
    await page.getByRole("button", { name: "Pressed 1" }).waitFor();
    await page.close();
  });

  it("is still for people who ask for less motion", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url, { reducedMotion: true });
    await mount(page, "scene");
    await untilState(page, "still");
    assert.equal(await page.getByRole("button").count(), 0);
    await page.close();
  });
});
