import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, untilAsleep, watchErrors } from "./helpers";
import { startServer } from "./server";

const offset = (page: Page): Promise<number> =>
  page.locator(".anwyn-marquee-track").evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);

describe("marquee in a real browser", () => {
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

  const open = async (): Promise<Page> => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "marquee", {}, { width: 480 });
    await page.waitForFunction(() => document.querySelectorAll(".anwyn-marquee-group").length > 2);
    return page;
  };
  const middle = async (page: Page): Promise<{ x: number; y: number }> => {
    const box = await page.locator(".anwyn-marquee-view").boundingBox();
    assert.ok(box);
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };

  it("goes by itself, and comes to rest under the mouse", async () => {
    const page = await open();
    const errors = watchErrors(page);
    const first = await offset(page);
    await eventually(async () => (await offset(page)) !== first, "it goes");
    const at = await middle(page);
    await page.mouse.move(at.x, at.y, { steps: 4 });
    await untilAsleep(page);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("is dragged by the mouse without following a link", async () => {
    const page = await open();
    const at = await middle(page);
    await page.mouse.move(at.x, at.y, { steps: 4 });
    await untilAsleep(page);
    const from = await offset(page);
    await page.mouse.down();
    await page.mouse.move(at.x - 50, at.y, { steps: 5 });
    const moved = await offset(page);
    await page.mouse.up();
    // One group's width apart is the same place.
    const period = await page
      .locator(".anwyn-marquee-group")
      .first()
      .evaluate((el: HTMLElement) => el.offsetWidth);
    assert.ok(Math.abs(((((from - moved) % period) + period) % period) - 50) < 2);
    assert.equal(new URL(page.url()).hash, "");
    await page.close();
  });

  it("shows the focused link and rests; the button stops it", async () => {
    const page = await open();
    await page.keyboard.press("Tab");
    await untilAsleep(page);
    const link = await page.getByRole("link", { name: "Oats" }).boundingBox();
    const view = await page.locator(".anwyn-marquee-view").boundingBox();
    assert.ok(link && view && link.x >= view.x - 1 && link.x + link.width <= view.x + view.width + 1);
    const pause = page.getByRole("button", { name: "Pause" });
    await pause.hover();
    await pause.click();
    await page.mouse.move(2, 500);
    await untilAsleep(page);
    assert.equal(await page.getByRole("button", { name: "Play" }).count(), 1);
    await page.close();
  });
});
