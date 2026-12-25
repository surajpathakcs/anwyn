import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, framesDuring, launch, mount, openHarness, untilAsleep, watchErrors } from "./helpers";
import { startServer } from "./server";

const level = (page: Page): Promise<number> =>
  page.locator(".anwyn-edge").evaluate((el) => Number(getComputedStyle(el, "::after").opacity));

describe("edge in a real browser", () => {
  let browser: Browser;
  let server: Awaited<ReturnType<typeof startServer>>;
  before(async () => {
    server = await startServer();
    // A light that never stops, drawn as fast as it can be, leaves the browser no time to answer.
    browser = await launch({ frameLimit: true });
  });
  after(async () => {
    await browser.close();
    await server.close();
  });

  it("lies exactly on the element, in its shape, and lets presses through", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "edge", { round: "4px 30px 12px 0px" });
    await eventually(async () => (await level(page)) > 0.9, "lit");
    const [light, card] = await page.evaluate(() => {
      const root = document.querySelector(".anwyn-edge");
      const el = document.querySelector("#card");
      if (!root || !el) return [];
      const [a, b] = [getComputedStyle(root, "::after"), getComputedStyle(el)];
      return [a, b].map((s) => [s.width, s.height, s.borderRadius]);
    });
    assert.deepEqual(light, card);
    await page.getByRole("button").click();
    assert.equal(await page.locator("#card").getAttribute("aria-busy"), "true");
    // Another size, and it follows.
    await page.locator("#card").evaluate((el) => (el.style.width = "200px"));
    await eventually(
      () => page.locator(".anwyn-edge").evaluate((el) => getComputedStyle(el, "::after").width === "200px"),
      "the new size",
    );
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("is lit while the work runs, settles when it's done, and sleeps", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "edge", { when: "busy" });
    await untilAsleep(page);
    assert.equal(await level(page), 0);
    await page.getByRole("button").click();
    await eventually(async () => (await level(page)) > 0.9, "lit");
    await page.getByRole("button").click();
    await eventually(async () => (await level(page)) === 0, "gone");
    await untilAsleep(page);
    await page.close();
  });

  it("costs nothing out of view, and goes once round", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "edge", {});
    await eventually(async () => (await level(page)) > 0.9, "lit");
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(200);
    assert.equal(await framesDuring(page, 300), 0);
    await mount(page, "edge", { when: "once", pace: 4 });
    await eventually(async () => (await level(page)) > 0.9, "lit");
    await eventually(async () => (await level(page)) === 0, "over", 20_000);
    await page.close();
  });

  it("follows the mouse, then the focus, and sleeps in between", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "edge", { kind: "pointer" });
    const ring = (): Promise<string> =>
      page.locator(".anwyn-edge").evaluate((el) => (el as HTMLElement).style.getPropertyValue("--anwyn-edge-ring"));
    const box = await page.locator("#card").boundingBox();
    assert.ok(box);
    await page.mouse.move(box.x + box.width / 2, box.y - 10);
    await untilAsleep(page);
    const top = await ring();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height + 10);
    await untilAsleep(page);
    assert.notEqual(await ring(), top);
    await page.mouse.move(box.x - 400, box.y - 400);
    await untilAsleep(page);
    const none = await ring();
    await page.keyboard.press("Tab");
    await untilAsleep(page);
    assert.notEqual(await ring(), none);
    await page.close();
  });
});
