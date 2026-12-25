// The checkout on a page of its own, by hand and by keyboard, against the built site. Run `npm run build` first.
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { createRequire } from "node:module";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { launch, watchErrors } from "../../../packages/anwyn/test/browser/helpers";

const PORT = 3470;
const site = `http://localhost:${PORT}`;
const checkout = `${site}/frames/sections/checkout`;

describe("the checkout", () => {
  let server: ChildProcess;
  let browser: Browser;
  before(async () => {
    const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
    server = spawn(process.execPath, [next, "start", "-p", String(PORT)], { stdio: "ignore" });
    while (!(await fetch(site).catch(() => null))) await new Promise((resolve) => setTimeout(resolve, 200));
    browser = await launch();
  });
  after(async () => {
    await browser.close();
    server.kill();
  });

  const knob = (page: Page) => page.locator(".anwyn-button-knob");
  const focused = (page: Page) => page.evaluate(() => document.activeElement?.getAttribute("aria-label"));
  const choose = async (page: Page, card: string): Promise<void> => {
    await page.getByRole("combobox", { name: "Pay with" }).click();
    await page.getByRole("option", { name: card }).click();
  };
  const paid = (page: Page) => page.locator(".anwyn-form-sent", { hasText: "Paid." }).waitFor();
  const slide = async (page: Page): Promise<void> => {
    await knob(page).hover();
    const bed = await page.locator(".anwyn-button-slide").boundingBox();
    assert.ok(bed);
    await page.mouse.down();
    await page.mouse.move(bed.x + bed.width - 8, bed.y + bed.height / 2, { steps: 8 });
    await page.mouse.up();
  };

  it("is refused, cut off, and then paid once, with the order held in between", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await page.goto(checkout);
    await slide(page);
    await page.locator(".anwyn-form-note", { hasText: "refused" }).waitFor();
    assert.equal(await focused(page), "Pay with");

    await choose(page, "Amex");
    await page.locator(".anwyn-form-note").waitFor({ state: "detached" });
    await slide(page);
    await page.getByText("The connection dropped").waitFor();
    assert.equal(await page.getByRole("combobox").count(), 0, "nothing can be changed while it's held");
    assert.equal(await focused(page), "Slide to try again");

    await slide(page);
    await paid(page);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("lets go of a held order once it's cancelled, with nothing typed lost", async () => {
    const page = await browser.newPage();
    await page.goto(checkout);
    await page.getByRole("button", { name: "Change" }).click();
    await page.getByLabel("Name").fill("Bea Corrin");
    await page.getByRole("combobox", { name: "Pay with" }).press("a");
    // Held down, it presses once: it doesn't go straight through the failure.
    await knob(page).focus();
    const failed = page.getByText("The connection dropped").waitFor();
    let isDown = true;
    const holding = (async () => {
      while (isDown) await page.keyboard.down("Enter");
    })();
    await failed;
    isDown = false;
    await holding;
    await page.keyboard.up("Enter");
    await page.getByRole("button", { name: "Cancel this payment" }).click();
    await page.getByText("Cancelled.").waitFor();
    assert.equal(await page.getByLabel("Name").inputValue(), "Bea Corrin");
    await page.getByRole("combobox", { name: "Pay with" }).press("v");
    await knob(page).press("Enter");
    await paid(page);
    await page.close();
  });

  it("never pays once it was asked to cancel", async () => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(checkout);
    await page.getByRole("combobox", { name: "Pay with" }).press("v");
    await context.setOffline(true);
    await knob(page).press("Enter");
    const cancel = page.getByRole("button", { name: "Cancel this payment" });
    await cancel.click();
    await page.getByText("We couldn’t reach the bank to cancel").waitFor();
    // Back online, it finishes the cancelling. Enter pressed over and over is still about Cancel.
    await cancel.focus();
    await context.setOffline(false);
    const end = Date.now() + 3500;
    while (Date.now() < end) {
      await page.keyboard.press("Enter");
      await page.waitForTimeout(150);
    }
    assert.equal(await page.getByText("Cancelled.").count(), 1);
    assert.equal(await page.getByText("Paid.").count(), 0);
    assert.equal(await page.locator("form").getAttribute("data-anwyn-status"), "failed", "nothing new was sent");
    await context.close();
  });

  it("keeps a card typed by hand while another is tried", async () => {
    const page = await browser.newPage();
    await page.goto(checkout);
    await choose(page, "Another card");
    await page.getByLabel("Card number").fill("1234");
    await page.getByLabel("Expires").fill("8/2099");
    await knob(page).press("Enter");
    await page.getByText("Type the long number").first().waitFor();
    await page.getByLabel("Card number").fill("4242 4242 4242 4242");
    await choose(page, "Visa ending 4242");
    await choose(page, "Another card");
    assert.equal(await page.getByLabel("Card number").inputValue(), "4242 4242 4242 4242");
    assert.equal(await page.getByLabel("Card number").getAttribute("aria-invalid"), null);
    await choose(page, "Visa ending 4242");
    await knob(page).press("Enter");
    await paid(page);
    await page.close();
  });

  it("can be paid without a mouse", async () => {
    const page = await browser.newPage();
    await page.goto(checkout);
    await page.getByRole("combobox", { name: "Pay with" }).press("v");
    await knob(page).press("Enter");
    await paid(page);
    await page.close();
  });
});
