import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const turn = async (page: Page): Promise<void> => {
  const button = page.getByRole("button", { name: "Turn" });
  await button.hover();
  await button.click();
};
const settled = (page: Page): Promise<unknown> =>
  page.waitForFunction(() => !document.querySelector(".anwyn-skeleton-overlay, .anwyn-skeleton-before"));

describe("skeleton in a real browser", () => {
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

  it("lays a bar over every line and a block over the button, and hides what they stand for", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "skeleton");
    const seen = await page.evaluate(() => {
      const rect = (el: Element | null) => {
        const { x, y, width, height } = el?.getBoundingClientRect() ?? new DOMRect();
        return [x, y, width, height].map(Math.round);
      };
      const bars = [...document.querySelectorAll(".anwyn-skeleton-bar")];
      const button = document.querySelector(".anwyn-skeleton-content button");
      const words = document.querySelector(".anwyn-skeleton-content p");
      return {
        count: bars.length,
        block: rect(bars.at(-1) ?? null),
        button: rect(button),
        buttonOpacity: button && getComputedStyle(button).opacity,
        ink: words && getComputedStyle(words).color,
      };
    });
    assert.equal(seen.count, 4); // the name, two lines, the button
    assert.deepEqual(seen.block, seen.button);
    assert.equal(seen.buttonOpacity, "0");
    assert.equal(seen.ink, "rgba(0, 0, 0, 0)");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("arrives, leaves nothing behind, and can be used", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "skeleton");
    await page.waitForTimeout(200);
    await turn(page);
    await settled(page);
    await page.waitForFunction(() => document.getAnimations().length === 0);
    const write = page.getByRole("button", { name: "Write" });
    await write.hover();
    await write.click();
    assert.equal(await write.evaluate((el) => el === document.activeElement), true);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("can turn back halfway, by keyboard, and still ends clean", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "skeleton", { start: false });
    await page.getByRole("button", { name: "Turn" }).focus();
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press("Enter");
      await page.waitForTimeout(90);
    }
    await settled(page);
    assert.equal(await page.getByRole("heading", { name: "Isla Munro" }).count(), 1);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("changes at once with reduced motion", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url, { reducedMotion: true });
    await mount(page, "skeleton");
    await page.waitForTimeout(200);
    await turn(page);
    assert.equal(await page.locator(".anwyn-skeleton-overlay").count(), 0);
    await page.close();
  });
});
