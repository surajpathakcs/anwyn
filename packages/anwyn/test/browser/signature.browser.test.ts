import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, untilAsleep, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("signature in a real browser", () => {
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

  const open = async (options: { width?: number; dark?: boolean } = {}) => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url, { dark: options.dark });
    await mount(page, "signature", {}, options.width ? { width: options.width } : undefined);
    return { page, errors };
  };

  const sign = async (page: Page): Promise<void> => {
    const pad = page.getByRole("img");
    await pad.scrollIntoViewIfNeeded();
    const box = await pad.boundingBox();
    assert.ok(box);
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.6);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.3, { steps: 8 });
    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.65, { steps: 8 });
    await page.mouse.up();
  };

  it("a drag leaves ink, the form gets its SVG, and it sleeps", async () => {
    const { page, errors } = await open();
    await sign(page);
    await eventually(async () => (await page.getByRole("img", { name: "Signed, 1 stroke" }).count()) === 1, "signed");
    const value = await page.locator('select[name="signature"]').inputValue();
    assert.match(value, /^<svg [^>]*viewBox=.*<path d="M.*Z"\/><\/svg>$/);
    const ink = await page.locator(".anwyn-signature-pad path").first().boundingBox();
    assert.ok(ink && ink.width > 100 && ink.height > 30);
    await untilAsleep(page);
    await page.getByRole("button", { name: "Clear" }).click();
    await eventually(async () => (await page.locator(".anwyn-signature-pad path[d]").count()) === 0, "drawn out");
    await page.getByRole("button", { name: "Undo" }).click();
    assert.equal(await page.locator('select[name="signature"]').inputValue(), value);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("can be typed, and nothing spills at 320 px in the dark", async () => {
    const { page, errors } = await open({ width: 320, dark: true });
    await page.getByRole("button", { name: "Type it instead" }).click();
    await page.getByRole("textbox", { name: "Your name" }).fill("W".repeat(60));
    assert.match(await page.locator('select[name="signature"]').inputValue(), /<text [^>]*>W{60}<\/text>/);
    assert.equal(await page.locator("form").evaluate((el) => el.scrollWidth <= el.clientWidth), true);
    const colour = await page.locator(".anwyn-signature").evaluate((el) => getComputedStyle(el).color);
    assert.equal(colour, "rgb(237, 237, 237)");
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
