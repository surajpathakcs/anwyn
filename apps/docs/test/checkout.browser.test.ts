// The checkout on the home page, by hand and by keyboard, against the built site. Run `npm run build` first.
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { createRequire } from "node:module";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { launch, watchErrors } from "../../../packages/anwyn/test/browser/helpers";

const PORT = 3470;
const site = `http://localhost:${PORT}`;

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
    await page.goto(site);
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
    await page.goto(site);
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

  it("can be paid without a mouse", async () => {
    const page = await browser.newPage();
    await page.goto(site);
    await page.getByRole("combobox", { name: "Pay with" }).press("v");
    await knob(page).press("Enter");
    await paid(page);
    await page.close();
  });
});
