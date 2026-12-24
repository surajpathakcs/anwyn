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
    assert.equal(await page.locator("form [inert]").count(), 1);
    assert.equal(await focused(page), "Slide to try again");

    await slide(page);
    await page.getByText("Paid. Thank you.").waitFor();
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("can be paid without a mouse", async () => {
    const page = await browser.newPage();
    await page.goto(site);
    await page.getByRole("combobox", { name: "Pay with" }).press("v");
    await knob(page).press("Enter");
    await page.getByText("Paid. Thank you.").waitFor();
    await page.close();
  });
});
