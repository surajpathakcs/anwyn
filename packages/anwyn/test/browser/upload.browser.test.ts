import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser } from "playwright-core";
import { launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const file = (name: string) => ({ name, mimeType: "text/plain", buffer: Buffer.from("abc") });

describe("upload in a real browser", () => {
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

  it("opens the chooser from the sheet, takes the files and removes one", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "upload", {});
    const face = page.locator(".anwyn-upload-face");
    await face.hover();
    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), face.click()]);
    await chooser.setFiles([file("one.txt"), file("two.txt")]);
    await page.locator('[data-status="done"]').nth(1).waitFor();
    const remove = page.getByRole("button", { name: "Remove: one.txt" });
    await remove.hover();
    await remove.click();
    assert.equal(await page.getByRole("listitem").count(), 1);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("opens the chooser from the keyboard", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "upload", {});
    await page.keyboard.press("Tab");
    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.keyboard.press("Enter")]);
    await chooser.setFiles([file("three.txt")]);
    await page.locator('[data-status="done"]').waitFor();
    await page.close();
  });
});
