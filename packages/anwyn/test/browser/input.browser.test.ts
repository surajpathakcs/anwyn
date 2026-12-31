import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, pause, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("input in a real browser", () => {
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
  const open = async (): Promise<{ page: Page; errors: () => string[] }> => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "input");
    return { page, errors };
  };

  it("the label steps aside, the outline starts at the pointer, and a mistake unfolds beneath", async () => {
    const { page, errors } = await open();
    const input = page.getByRole("textbox", { name: "Email" });
    const label = page.locator(".anwyn-input-field > label").first();
    const resting = await label.boundingBox();
    await input.hover({ position: { x: 40, y: 20 } });
    await input.click({ position: { x: 40, y: 20 } });
    const x = await page
      .locator(".anwyn-input-field")
      .first()
      .evaluate((el: HTMLElement) => parseFloat(el.style.getPropertyValue("--anwyn-input-x")));
    assert.ok(Math.abs(x - 40) < 1.5, `outline from ${x}`);
    await pause(page, 400);
    const aside = await label.boundingBox();
    assert.ok(resting && aside && aside.y < resting.y && Math.abs(aside.height / resting.height - 0.75) < 0.01);

    await page.keyboard.type("isla");
    await page.keyboard.press("Tab");
    const error = page.getByText("An address has an @ in it.");
    await error.waitFor({ state: "visible" });
    await eventually(async () => ((await error.boundingBox())?.height ?? 0) > 16, "it has its height");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("shows a password without moving the caret or the focus", async () => {
    const { page, errors } = await open();
    const input = page.getByLabel("Password", { exact: true });
    await input.hover();
    await input.click();
    await page.keyboard.type("heather");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    const eye = page.getByRole("button", { name: "Show password" });
    await eye.hover();
    await eye.click();
    await page.keyboard.type("-");
    assert.equal(await input.inputValue(), "heath-er");
    assert.equal(await input.getAttribute("type"), "text");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("types, corrects and pastes a code", async () => {
    const { page, errors } = await open();
    const code = page.getByRole("textbox", { name: "Code" });
    await code.hover();
    await code.click();
    await page.keyboard.type("48x2914");
    assert.equal(await code.inputValue(), "482914");
    await page.getByText("That isn't it.").waitFor({ state: "visible" });

    // The third cell holds its digit, and typing replaces it.
    const box = await code.boundingBox();
    assert.ok(box);
    await page.mouse.move(box.x + (box.width * 2.5) / 6, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.up();
    await page.keyboard.type("7");
    assert.equal(await code.inputValue(), "487914");
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Backspace");
    assert.equal(await code.inputValue(), "4814");

    const email = page.getByRole("textbox", { name: "Email" });
    await email.hover();
    await email.click();
    await page.keyboard.type("482 913");
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("ControlOrMeta+c");
    await code.hover();
    await code.click();
    await page.keyboard.press("ControlOrMeta+v");
    assert.equal(await code.inputValue(), "482913");
    await pause(page, 700);
    assert.equal(
      await page
        .locator(".anwyn-input-cells")
        .innerText()
        .then((t) => t.replace(/\s/g, "")),
      "482913",
    );
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
