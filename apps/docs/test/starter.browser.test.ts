// The starter as a new customer of it meets it: from the site, through sign-up, to work in the app and out again. Run
// `npm run build` first, or set SITE to one that's running. For a project it was installed into, set INSTALLED=1 too.
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { createRequire } from "node:module";
import { after, afterEach, before, describe, it } from "node:test";
import type { Browser, BrowserContextOptions, Page } from "playwright-core";
import { eventually, launch, watchErrors } from "../../../packages/anwyn/test/browser/helpers";

const PORT = 3473;
const site = process.env.SITE ?? `http://localhost:${PORT}`;
const isInstalled = Boolean(process.env.INSTALLED);
const home = isInstalled ? site : `${site}/templates/starter`;
const account = isInstalled ? `${site}/account` : `${site}/templates/account`;
const app = `${home}/app`;

describe("the starter", () => {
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
  // Also after a failure, so that one doesn't slow down the rest.
  afterEach(() => Promise.all(browser.contexts().map((context) => context.close())));
  after(async () => {
    await browser.close();
    server?.kill();
  });

  const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name }).last();
  const box = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true }).last();
  const client = (page: Page) => page.getByRole("combobox", { name: "Client" }).last();
  const heading = (page: Page, name: string | RegExp) => page.getByRole("heading", { name }).first();
  const note = (page: Page, text: string | RegExp) => page.getByText(text).first().waitFor();
  /** Waits for the address, as `next/link` and the router change it. */
  const at = (page: Page, address: string) => page.waitForURL((url) => url.href.split(/[?#]/)[0] === address);

  const open = async (options?: BrowserContextOptions): Promise<Page> => {
    const page = await browser.newPage(options);
    await page.goto(home);
    // The question about cookies, answered once.
    await button(page, "No, thanks")
      .click({ timeout: 5000 })
      .catch(() => undefined);
    return page;
  };
  const signIn = async (page: Page): Promise<void> => {
    await box(page, "Email").fill("robin@farland.test");
    await button(page, /^Continue$/).click();
    await button(page, "Use it").click();
  };
  /** From the front page to an account with nothing in it. */
  const signUp = async (page: Page): Promise<void> => {
    await page
      .getByRole("link", { name: /start|free/i })
      .first()
      .click();
    await at(page, account);
    await signIn(page);
    await box(page, "Your name").fill("Robin Hale");
    await button(page, /^Continue$/).click();
    await box(page, "Company name").fill("Farland Studio");
    await button(page, /^Continue$/).click();
    await button(page, /later/).click();
    await button(page, /14 days/).click();
    await button(page, "Open Farland Studio").click();
    await at(page, app);
    await heading(page, "Let’s get you paid").waitFor();
  };
  const spoil = async (page: Page, name: string): Promise<void> => {
    await button(page, /Try what goes wrong/).click();
    await page.getByRole("switch", { name }).click({ force: true });
    await page.keyboard.press("Escape");
    await page.getByRole("switch", { name }).waitFor({ state: "hidden" });
  };
  const fillInvoice = async (page: Page): Promise<void> => {
    await client(page).fill("Harbour Coffee");
    await box(page, "Their email").fill("maya@harbourcoffee.example");
    await box(page, "What it’s for").fill("Menu and signs");
    await box(page, "Price in £").fill("1,240.50");
  };
  /** Whatever the last press took away, the keyboard is somewhere that makes sense, and not back at the top. */
  const focusOn = (page: Page, id: string | RegExp) =>
    eventually(
      async () => {
        const now = await page.evaluate(() => document.activeElement?.id ?? "");
        return typeof id === "string" ? now === id : id.test(now);
      },
      `the focus goes to ${String(id)}`,
    );
  const step = (page: Page, name: string) => page.getByRole("listitem").filter({ hasText: name }).first();

  it("goes from the front page to a first invoice, ticks the step, and signs out to the front page", async () => {
    const page = await open();
    const errors = watchErrors(page);
    await signUp(page);
    await step(page, "Send your first invoice").waitFor();
    await page.getByRole("link", { name: "Write one" }).click();
    await at(page, `${app}/invoices/new`);

    // Sent too soon: it says what's missing, and puts them there.
    await button(page, "Send it").click();
    await note(page, "Who is it for?");
    await fillInvoice(page);
    await button(page, "Send it").click();
    await at(page, `${app}/invoices`);
    const panel = page.getByRole("dialog", { name: "Invoice" });
    await panel.getByText("£1,240.50").first().waitFor();
    await page.keyboard.press("Escape");
    await panel.waitFor({ state: "hidden" });
    await eventually(() => page.evaluate(() => document.activeElement?.id === "content"), "the page takes the focus");
    await page.getByRole("cell", { name: "£1,240.50" }).waitFor();

    await page.getByRole("link", { name: "Overview" }).first().click();
    await heading(page, /You’re owed £1,240.50/).waitFor();
    await note(page, /1 of 3/);
    await button(page, /Robin Hale/).click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();
    await page.waitForURL((url) => url.href.replace(/\/$/, "") === home);
    // A link into the app is where they are after signing in.
    await page.goto(`${app}/invoices?status=late`);
    await page.waitForURL((url) => url.href.startsWith(account) && url.searchParams.has("next"));
    await signIn(page);
    await page.waitForURL(`${app}/invoices?status=late`);
    assert.deepEqual(errors(), []);
  });

  it("sends whoever has no company to the first steps", async () => {
    const page = await open();
    await page.goto(account);
    await signIn(page);
    await box(page, "Your name").waitFor();
    await page.goto(app);
    await at(page, `${account}/welcome`);
  });

  it("reminds the ones who are late, takes it back, and marks one as paid", async () => {
    const page = await open();
    await signUp(page);
    await button(page, "Look around with examples").click();
    await heading(page, "Worth a nudge").waitFor();
    await focusOn(page, "overview");
    await page
      .getByRole("button", { name: /^Remind / })
      .first()
      .click();
    await note(page, "Reminded today");
    await focusOn(page, /^row-/);
    await page.getByRole("button", { name: "Undo" }).click();
    await note(page, "Taken back");
    await button(page, /^(Hide|Put away)/).click();
    await focusOn(page, "overview");
    await page.getByRole("link", { name: "Everyone who is late" }).click();
    const rows = page.getByRole("row").filter({ hasText: "Late" });
    await rows.nth(1).waitFor();
    const count = await rows.count();
    await page.getByRole("checkbox", { name: /all/i }).first().click({ force: true });
    await button(page, "Send a reminder").click();
    await note(page, `Sending ${String(count)} reminders`);
    const reminded = async () => Promise.all((await rows.all()).map((row) => row.innerText()));
    const now = await reminded();
    await page.getByRole("button", { name: "Undo" }).click();
    await note(page, "Taken back");
    await eventually(async () => (await reminded()).join() !== now.join(), "the rows go back to what they were");

    await rows.first().getByRole("cell").nth(1).click();
    await button(page, "Mark as paid").click();
    await note(page, /has paid/);
    await page.keyboard.press("Escape");
    await eventually(async () => (await rows.count()) === count - 1, "it's no longer among the late");
  });

  it("keeps a half-written invoice when the connection drops and when the session ends", async () => {
    const page = await open();
    await signUp(page);
    await page.goto(`${app}/invoices/new`);
    await box(page, "Their email").waitFor();
    await fillInvoice(page);
    await spoil(page, "The connection drops");
    await button(page, "Send it").click();
    await note(page, /connection|try again/i);
    assert.equal(await box(page, "What it’s for").inputValue(), "Menu and signs");
    await spoil(page, "The connection drops");
    await spoil(page, "The session ends");
    await button(page, /Send it|again/i).click();
    await page.getByRole("dialog", { name: /signed out/i }).waitFor();
    await button(page, "Use it").click();
    await note(page, "Sent to Harbour Coffee");
  });

  it("keeps a draft to finish later, and changes what a reminder says", async () => {
    const page = await open();
    await signUp(page);
    // The steps after the first are folded until they're pressed.
    await button(page, /Read the reminder/).click();
    await button(page, "Read it").click();
    await box(page, "What it says").fill("A small nudge, from all of us.");
    await button(page, "Save it").click();
    await note(page, "Your reminder is saved");
    await note(page, /1 of 3/);

    await page.goto(`${app}/invoices/new`);
    await client(page).fill("Fern & Daughters");
    await button(page, "Keep as a draft").click();
    await note(page, "Kept as a draft");
    await page.getByRole("cell", { name: "Fern & Daughters", exact: true }).click();
    await page.getByRole("link", { name: "Finish it" }).click();
    await heading(page, "Finish the invoice").waitFor();
    assert.equal(await client(page).inputValue(), "Fern & Daughters");
  });

  it("keeps what was being written, makes one invoice of two presses, and refuses a price it can't read", async () => {
    const page = await open();
    // As on another device over plain http.
    await page.addInitScript(() => Object.defineProperty(crypto, "randomUUID", { value: undefined }));
    await page.reload();
    await signUp(page);
    await page.goto(`${app}/invoices/new`);
    await box(page, "Their email").waitFor();
    await fillInvoice(page);
    await box(page, "Price in £").fill("12,50");
    await button(page, "Keep as a draft").click();
    await note(page, "Write it like 1,240.50");
    await box(page, "Price in £").fill("1,240.50");

    await page.getByRole("link", { name: "Leave it for now" }).click();
    await at(page, `${app}/invoices`);
    await page.goto(`${app}/invoices/new`);
    await note(page, "This is how you left it.");
    assert.equal(await box(page, "Price in £").inputValue(), "1,240.50");

    await page.evaluate(() => {
      for (const name of ["Keep as a draft", "Send it"])
        [...document.querySelectorAll("button")].find((one) => one.textContent.includes(name))?.click();
    });
    await at(page, `${app}/invoices`);
    await page.getByRole("cell", { name: "£1,240.50" }).waitFor();
    assert.equal(await page.getByRole("cell", { name: "£1,240.50" }).count(), 1);

    // The address we fill in belongs to the client, and one they typed is theirs.
    await page.goto(`${app}/invoices/new`);
    await box(page, "Their email").waitFor();
    assert.equal(await client(page).inputValue(), "");
    await eventually(async () => (await page.locator("#known-clients option").count()) > 0, "it knows the client");
    await client(page).fill("Harbour Coffee");
    assert.equal(await box(page, "Their email").inputValue(), "maya@harbourcoffee.example");
    await client(page).fill("Someone new");
    assert.equal(await box(page, "Their email").inputValue(), "");
    await box(page, "Their email").fill("typed@new.example");
    await client(page).fill("Someone newer");
    assert.equal(await box(page, "Their email").inputValue(), "typed@new.example");
  });

  it("offers the plan to its owner alone, and tells everyone when a payment is missed", async () => {
    const page = await open();
    const title = /last payment/;
    const miss = async (): Promise<void> => {
      await button(page, /Try what goes wrong/).click();
      await button(page, "Miss a payment").click();
      await page.waitForURL((url) => url.pathname.endsWith("/settings/billing"));
      await page.goto(`${app}/invoices`);
      await note(page, title);
    };
    await signUp(page);
    await miss();
    await page.getByRole("link", { name: "See to it" }).waitFor();

    await page.goto(`${account}/join?invite=welcome`);
    await button(page, /join/i).click();
    await page.waitForURL((url) => !url.pathname.endsWith("/join"));
    await page.goto(app);
    await heading(page, "Worth a nudge").waitFor();
    await miss();
    await note(page, /Only an owner can see to it/);
    assert.equal(await page.getByRole("link", { name: "See to it" }).count(), 0);
    await page.keyboard.press("Control+k");
    await page.getByRole("option", { name: "Write an invoice" }).waitFor();
    assert.equal(await page.getByRole("option", { name: /Change plan|Invite someone/ }).count(), 0);
    await page.goto(`${app}/settings/keys`);
    await note(page, "Keys are for owners and admins");
  });

  it("makes a key, and finds every page from the search box", async () => {
    const page = await open();
    await signUp(page);
    await page.keyboard.press("Control+k");
    await page.keyboard.type("api");
    await page.keyboard.press("Enter");
    await at(page, `${app}/settings/keys`);
    await button(page, /(make|create|new).* key/i).click();
    await page.getByRole("dialog").getByRole("textbox").first().fill("Website");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /make|create/i })
      .last()
      .click();
    await page.locator("text=/fl_live_/").first().waitFor();
  });

  it("fits a small phone, page by page", async () => {
    const page = await open({ viewport: { width: 320, height: 700 }, hasTouch: true, isMobile: true });
    const errors = watchErrors(page);
    await signUp(page);
    await button(page, "Look around with examples").click();
    await heading(page, "Worth a nudge").waitFor();
    const paths = [
      "",
      "/invoices",
      "/invoices/new",
      "/settings",
      "/settings/team",
      "/settings/billing",
      "/settings/keys",
    ];
    for (const address of [home, `${home}/pricing`, `${home}/privacy`, ...paths.map((path) => app + path)]) {
      await page.goto(address);
      await page.getByRole("heading", { level: 1 }).first().waitFor();
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(over <= 0, `${address} is ${String(over)}px too wide`);
    }
    assert.deepEqual(errors(), []);
  });
});
