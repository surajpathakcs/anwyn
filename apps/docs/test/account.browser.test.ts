// The account flow as a new person meets it, against the built site. Run `npm run build` first, or set SITE to one that's running.
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { createRequire } from "node:module";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { launch, watchErrors } from "../../../packages/anwyn/test/browser/helpers";

const PORT = 3471;
const site = process.env.SITE ?? `http://localhost:${PORT}`;
const account = `${site}/templates/account`;

describe("from sign-up to paid", () => {
  let server: ChildProcess | undefined;
  let browser: Browser;
  before(async () => {
    if (!process.env.SITE) {
      const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
      server = spawn(process.execPath, [next, "start", "-p", String(PORT)], { stdio: "ignore" });
      while (!(await fetch(site).catch(() => null))) await new Promise((resolve) => setTimeout(resolve, 200));
    }
    browser = await launch();
  });
  after(async () => {
    await browser.close();
    server?.kill();
  });

  const press = (page: Page, name: string | RegExp) => page.getByRole("button", { name }).last().click();
  const signIn = async (page: Page): Promise<void> => {
    await page.goto(account);
    await page.getByRole("textbox", { name: "Email" }).fill("robin@farland.test");
    await press(page, /^Continue$/);
    await press(page, "Use it");
  };
  const settle = async (page: Page): Promise<void> => {
    await signIn(page);
    await page.getByRole("textbox", { name: "Your name" }).fill("Robin Hale");
    await press(page, /^Continue$/);
    await page.getByRole("textbox", { name: "Company name" }).fill("Farland Studio");
    await press(page, /^Continue$/);
    await press(page, /later/);
    await press(page, /14 days/);
    await press(page, "Open Farland Studio");
    await page.getByRole("heading", { name: "Profile" }).waitFor();
  };
  /** Switches on something that goes wrong. */
  const spoil = async (page: Page, name: string): Promise<void> => {
    await press(page, /Try what goes wrong/);
    await page.getByRole("switch", { name }).check({ force: true });
    await page.keyboard.press("Escape");
  };

  it("takes a new person from an email address to their own settings", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await settle(page);
    assert.equal(await page.getByRole("textbox", { name: "Your name" }).last().inputValue(), "Robin Hale");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("asks for a new sign-in on the spot when the session ends, and still saves what was typed", async () => {
    const page = await browser.newPage();
    await settle(page);
    // The list of devices asks too. Let it finish, so that saving is what finds the session gone.
    await page.getByText("You're here").first().waitFor();
    await spoil(page, "The session ends");
    await page.getByRole("textbox", { name: "Your name" }).last().fill("Robin H.");
    await press(page, "Save");
    await page.getByRole("dialog", { name: /signed out/i }).waitFor();
    await press(page, "Use it");
    await page.getByText("Your name is saved").first().waitFor();
    await page.reload();
    await page.getByRole("heading", { name: "Profile" }).waitFor();
    assert.equal(await page.getByRole("textbox", { name: "Your name" }).last().inputValue(), "Robin H.");
    await page.close();
  });

  it("keeps the order when a card is declined, and takes it the second time", async () => {
    const page = await browser.newPage();
    await settle(page);
    await page.goto(`${account}/pay?plan=team&every=year`);
    await page.getByRole("button", { name: /^Pay £290/ }).waitFor();
    await spoil(page, "The card is declined");
    await press(page, /^Pay/);
    await page
      .getByText(/Your bank said no/)
      .first()
      .waitFor();
    await page
      .getByRole("button", { name: /pay|again/i })
      .last()
      .click();
    await page.getByRole("heading", { name: /paid/ }).waitFor();
    await press(page, /billing/i);
    await page.getByText("£290").first().waitFor();
    await page.close();
  });
});
