import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { engine, launch, mount, openHarness, untilAsleep, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("dock in a real browser", () => {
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
    await mount(page, "dock", {}, { width: 480 });
    // The stylesheet has to be in before anything is measured.
    await page.waitForFunction(() => document.querySelector<HTMLElement>(".anwyn-dock-item")?.offsetWidth === 56);
    return page;
  };
  const box = async (page: Page, name: string) => {
    const found = await page.getByRole("button", { name }).boundingBox();
    assert.ok(found);
    return found;
  };

  it("swells under the mouse without sliding from under it, and settles back", async () => {
    const page = await open();
    const errors = watchErrors(page);
    const rest = await box(page, "Boots");
    const x = rest.x + rest.width / 2;
    const y = rest.y + rest.height / 2;
    await page.mouse.move(x, y, { steps: 4 });
    await untilAsleep(page);
    const big = await box(page, "Boots");
    assert.ok(Math.abs(big.width - rest.width * 1.6) < 1);
    assert.ok(Math.abs(big.x + big.width / 2 - x) < 1);
    const next = await box(page, "Map");
    assert.ok(next.x >= big.x + big.width);
    assert.equal(await page.locator(".anwyn-dock-label").textContent(), "Boots");
    await page.mouse.move(2, 2);
    await untilAsleep(page);
    assert.deepEqual(await box(page, "Boots"), rest);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  const chromiumOnly = engine === "chrome" ? false : "only Chromium can bend what is behind an element";
  it("bends what is behind it, and the lens grows with the bed", { skip: chromiumOnly }, async () => {
    const page = await open();
    const lens = page.locator(".anwyn-dock-lens filter");
    await lens.waitFor({ state: "attached" });
    const fits = () =>
      page.waitForFunction(() => {
        const bed = document.querySelector<HTMLElement>(".anwyn-dock-bed");
        const [middle, , end] = document.querySelectorAll(".anwyn-dock-lens feImage");
        const long = bed?.offsetWidth ?? 0;
        const reached = Number(end.getAttribute("x")) + Number(end.getAttribute("width"));
        return long > 0 && Number(middle.getAttribute("width")) === long && reached === long;
      });
    await fits();
    const before = Number(await lens.getAttribute("width"));
    const at = await box(page, "Boots");
    await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2, { steps: 4 });
    await untilAsleep(page);
    await fits();
    assert.ok(Number(await lens.getAttribute("width")) > before + 40);
    await page.close();
  });

  it("is frosted where the browser can't bend", { skip: engine === "chrome" && "Chrome can" }, async () => {
    const page = await open();
    const frost = await page.locator(".anwyn-dock-bed").evaluate((el) => {
      const style = getComputedStyle(el);
      return style.backdropFilter || style.getPropertyValue("-webkit-backdrop-filter");
    });
    assert.match(frost, /^blur\(24px\)/);
    assert.equal(await page.locator(".anwyn-dock-lens").count(), 0);
    await page.close();
  });

  it("chooses with a real click", async () => {
    const page = await open();
    const at = await box(page, "Map");
    await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2, { steps: 4 });
    await page.mouse.down();
    await page.mouse.up();
    assert.equal(await page.locator("output").textContent(), "Map");
    await page.close();
  });

  it("goes along by keyboard, swelling the focused icon", async () => {
    const page = await open();
    await page.keyboard.press("Tab");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await untilAsleep(page);
    assert.equal(await page.locator("output").textContent(), "Key");
    assert.ok((await box(page, "Key")).width > 85);
    await page.close();
  });
});
