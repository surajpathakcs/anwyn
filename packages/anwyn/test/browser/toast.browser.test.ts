import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { framesDuring, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const count = (page: Page, n: number) =>
  page.waitForFunction((want) => document.querySelectorAll(".anwyn-toast").length === want, n);
const atRest = (page: Page) =>
  page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== "running"));

describe("toast in a real browser", () => {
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

  it("follows work in one message, and leaves by itself", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "toast");
    await page.getByRole("button", { name: "Save" }).click();
    await page.waitForSelector('.anwyn-toast[data-status="busy"]');
    await page.waitForSelector('.anwyn-toast[data-status="done"]');
    assert.equal(await page.locator(".anwyn-toast").count(), 1);
    await count(page, 0);
    assert.equal(await framesDuring(page, 300), 0);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("can be pressed over a modal dialog, which stays open", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "toast");
    await page.getByRole("button", { name: "Manage" }).click();
    await page.getByRole("button", { name: "Delete" }).click();
    await page.waitForSelector("dialog .anwyn-toast[data-seen]");
    await atRest(page);
    const box = await page.getByRole("button", { name: "Undo" }).boundingBox();
    assert.ok(box);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await count(page, 0);
    assert.equal(await page.evaluate(() => document.body.dataset.undone), "yes");
    assert.equal(await page.locator("dialog[open]:not([data-leaving])").count(), 1);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("spreads out without overlaps under the mouse, and a swipe takes one away", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "toast");
    for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Say" }).click();
    await atRest(page);
    const boxes = async () => {
      const all = await Promise.all((await page.locator(".anwyn-toast").all()).map((toast) => toast.boundingBox()));
      return all.map((box) => box ?? { x: 0, y: 0, width: 0, height: 0 });
    };
    const [front, behind] = await boxes();
    assert.ok(Math.abs(front.y - behind.y - 10) < 1, "ten pixels show behind the first");
    await page.mouse.move(front.x + 60, front.y + 20);
    await page.waitForSelector("[data-spread]");
    await atRest(page);
    const [first, second, third] = await boxes();
    assert.ok(second.y + second.height < first.y && third.y + third.height < second.y);

    await page.mouse.down();
    await page.mouse.move(front.x + 300, front.y + 20, { steps: 5 });
    await page.mouse.up();
    await count(page, 2);
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
