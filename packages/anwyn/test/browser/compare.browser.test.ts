import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { fling, launch, mount, openHarness, untilAsleep, untilThrown, watchErrors } from "./helpers";
import { startServer } from "./server";

const edge = (page: Page): Promise<number> =>
  page.locator(".anwyn-compare").evaluate((el: HTMLElement) => Number(el.style.getPropertyValue("--anwyn-compare-at")));

async function boxOf(page: Page): Promise<{ x: number; y: number; width: number; height: number }> {
  const box = await page.locator(".anwyn-compare").boundingBox();
  assert.ok(box);
  return box;
}

describe("compare in a real browser", () => {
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

  it("follows a drag, then sleeps where it was left", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "compare");
    const box = await boxOf(page);
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width * 0.5, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.8, y, { steps: 8 });
    await page.waitForTimeout(400); // a hand that stops isn't throwing
    await page.mouse.up();
    await untilAsleep(page);
    assert.ok(Math.abs((await edge(page)) - 80) < 0.6);
    assert.equal(await page.locator("output").textContent(), "80");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("glides on when thrown", async () => {
    const page = await untilThrown(async () => {
      const page = await browser.newPage();
      await openHarness(page, server.url);
      await mount(page, "compare");
      const box = await boxOf(page);
      const from = { x: box.x + box.width * 0.5, y: box.y + box.height / 2 };
      return { page, thrown: await fling(page, from, box.width * 0.15) };
    });
    await untilAsleep(page);
    assert.ok((await edge(page)) > 66);
    await page.close();
  });

  it("works by keys", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "compare");
    await page.getByRole("slider", { name: "Compare" }).focus();
    await page.keyboard.press("End");
    await untilAsleep(page);
    assert.equal(await edge(page), 100);
    await page.keyboard.press("ArrowLeft");
    await untilAsleep(page);
    assert.equal(await edge(page), 99);
    await page.close();
  });
});
