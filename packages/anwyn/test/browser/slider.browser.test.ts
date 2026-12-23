import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser } from "playwright-core";
import { launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("slider in a real browser", () => {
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

  const open = async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "slider", {});
    const rail = await page.locator(".anwyn-slider-rail").first().boundingBox();
    assert.ok(rail);
    return { page, errors, rail, y: rail.y + rail.height / 2 };
  };

  it("a press calls the thumb, a mark draws it, and the arrows step on", async () => {
    const { page, errors, rail, y } = await open();
    const input = page.getByRole("slider", { name: "Warmth" });
    const x = rail.x + rail.width / 2 + 3;
    await page.mouse.move(x, y);
    await page.mouse.click(x, y);
    assert.equal(await input.inputValue(), "50");
    await page.keyboard.press("ArrowRight");
    assert.equal(await input.inputValue(), "51");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("a drag past the end stops at the end", async () => {
    const { page, rail, y } = await open();
    await page.mouse.move(rail.x + rail.width / 2, y);
    await page.mouse.down();
    await page.mouse.move(rail.x + rail.width + 40, y, { steps: 5 });
    await page.mouse.up();
    assert.equal(await page.getByRole("slider", { name: "Warmth" }).inputValue(), "100");
    await page.close();
  });

  it("two thumbs never cross", async () => {
    const { page } = await open();
    const rail = await page.locator(".anwyn-slider-rail").nth(1).boundingBox();
    assert.ok(rail);
    const y = rail.y + rail.height / 2;
    await page.mouse.move(rail.x + rail.width * 0.2, y);
    await page.mouse.down();
    await page.mouse.move(rail.x + rail.width, y, { steps: 5 });
    await page.mouse.up();
    assert.equal(await page.getByRole("slider", { name: "Price, lowest" }).inputValue(), "80");
    await page.close();
  });
});
