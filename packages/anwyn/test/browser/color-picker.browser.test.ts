import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Locator, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("color picker in a real browser", () => {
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

  async function open(props: Record<string, unknown> = {}): Promise<{ page: Page; errors: () => string[] }> {
    const page = await browser.newPage({ viewport: { width: 700, height: 900 } });
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "color-picker", props);
    await page.evaluate(() => window.scrollTo(0, 0));
    return { page, errors };
  }
  const says = (page: Page, what: "value" | "kept" | "heard", text: string): Promise<void> =>
    eventually(async () => (await page.locator(`[data-${what}]`).textContent()) === text, `${what} is ${text}`);
  const isFocused = (at: Locator): Promise<boolean> => at.evaluate((el) => el === document.activeElement);

  it("puts the thumb under the mouse, and tells the form once it's let go", async () => {
    const { page, errors } = await open();
    const square = page.locator(".anwyn-color-square").first();
    await square.hover();
    const box = await square.boundingBox();
    assert.ok(box);
    await page.mouse.move(box.x + 30, box.y + 30);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 4, { steps: 4 });
    const thumb = await page.locator(".anwyn-color-thumb").first().boundingBox();
    assert.ok(thumb);
    assert.ok(Math.abs(thumb.x + thumb.width / 2 - box.x - box.width / 2) < 1.5);
    assert.ok(Math.abs(thumb.y + thumb.height / 2 - box.y - box.height / 4) < 1.5);
    assert.equal(await page.locator("[data-heard]").textContent(), "");
    // Far past the corner is the corner: the hue at its fullest.
    await page.mouse.move(box.x + box.width + 90, box.y - 10, { steps: 3 });
    await page.mouse.up();
    await says(page, "kept", "#ff2e00");
    await says(page, "heard", "door=#ff2e00");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("keeps the hue through black with the keyboard", async () => {
    const { page } = await open();
    await page.getByRole("slider", { name: "Saturation" }).focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Home");
    await says(page, "value", "#000000");
    await page.keyboard.press("Tab");
    assert.equal(await isFocused(page.getByRole("slider", { name: "Hue" })), true);
    assert.equal(await page.getByRole("slider", { name: "Hue" }).inputValue(), "11");
    await page.close();
  });

  it("reads a name the browser knows", async () => {
    const { page } = await open();
    const field = page.getByRole("textbox", { name: "Door" });
    await field.fill("tomato");
    await field.press("Enter");
    await says(page, "value", "#ff6347");
    await field.fill("blurple");
    await field.press("Enter");
    assert.equal(await field.inputValue(), "#ff6347");
    await page.close();
  });

  it("opens beside its field, and Tab past the end goes on after it", async () => {
    const { page, errors } = await open();
    const opener = page.getByRole("button", { name: "Choose: Sign" });
    const dialog = page.getByRole("dialog", { name: "Sign" });
    await opener.hover();
    await opener.click();
    await dialog.waitFor();
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert.equal(await isFocused(opener), true);

    await page.keyboard.press("Enter");
    await dialog.getByRole("radio", { name: "Moss" }).click();
    await says(page, "heard", "sign=#4c6a4e");
    await page.keyboard.press("Tab");
    assert.equal(await isFocused(page.getByRole("button", { name: "After" })), true);
    await dialog.waitFor({ state: "hidden" });
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
