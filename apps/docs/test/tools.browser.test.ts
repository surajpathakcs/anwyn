// The working parts, each on a page of its own, against the built site. Run `npm run build` first.
// DOCS_URL tries them on a site that is running already.
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { createRequire } from "node:module";
import { after, before, describe, it } from "node:test";
import type { Browser, BrowserContext, Page } from "playwright-core";
import { launch } from "../../../packages/anwyn/test/browser/helpers";

const PORT = 3474;
const site = process.env.DOCS_URL ?? `http://localhost:${PORT}`;

describe("the working parts", () => {
  let server: ChildProcess | undefined;
  let browser: Browser;
  before(async () => {
    if (!process.env.DOCS_URL) {
      const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
      server = spawn(process.execPath, [next, "start", "-p", String(PORT)], { stdio: "ignore" });
    }
    while (!(await fetch(site).catch(() => null))) await new Promise((resolve) => setTimeout(resolve, 200));
    browser = await launch();
  });
  after(async () => {
    await browser.close();
    server?.kill();
  });

  /** Each has a context of its own, so one's cookies and drafts aren't another's. */
  async function on(slug: string, act: (page: Page, context: BrowserContext) => Promise<void>): Promise<void> {
    const context = await browser.newContext({ permissions: ["clipboard-read", "clipboard-write"] });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    await page.goto(`${site}/frames/sections/${slug}`);
    await act(page, context);
    assert.deepEqual(errors, []);
    await context.close();
  }
  const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: true });
  const focused = (page: Page) => page.evaluate(() => (document.activeElement?.textContent ?? "").slice(0, 40));
  const choice = async (context: BrowserContext) =>
    (await context.cookies()).find(({ name }) => name === "cookie-choice")?.value;

  it("cookies: loads nothing before yes, remembers it, and takes it back", () =>
    on("cookies", async (page, context) => {
      const loaded: string[] = [];
      await context.route("https://example.com/**", (route) => {
        loaded.push(route.request().url());
        return route.fulfill({ contentType: "text/javascript", body: "" });
      });
      const box = page.getByRole("region", { name: "Cookies" });
      await box.waitFor();
      assert.deepEqual(loaded, []);

      await button(page, "Let me choose").click();
      await page.getByText("Statistics", { exact: true }).click();
      await button(page, "Save my choice").click();
      await box.waitFor({ state: "hidden" });
      assert.equal(await choice(context), "analytics");
      await page.waitForFunction(() => document.querySelector('script[src*="your-analytics"]'));
      await page.reload();
      await page.waitForLoadState("networkidle");
      assert.equal(await box.count(), 0, "it doesn't ask twice");
      assert.ok(loaded.length > 0);
    }));

  it("cookies: no is remembered, and loads nothing", () =>
    on("cookies", async (page, context) => {
      await button(page, "No, thanks").click();
      await page.getByRole("region", { name: "Cookies" }).waitFor({ state: "hidden" });
      assert.equal(await choice(context), "none");
      assert.equal(await page.locator('script[src*="your-analytics"]').count(), 0);
    }));

  it("feedback: keeps what was typed when it's closed, and says thank you", () =>
    on("feedback", async (page) => {
      await button(page, "Feedback").click();
      await page.getByText("Idea", { exact: true }).click();
      await page.getByRole("textbox", { name: "What would make this better?" }).fill("A darker dark");
      await page.keyboard.press("Escape");
      await page.getByRole("dialog").waitFor({ state: "hidden" });
      assert.equal(await focused(page), "Feedback");
      await button(page, "Feedback").click();
      const field = page.locator("textarea");
      await field.waitFor();
      assert.equal(await field.inputValue(), "A darker dark");
      await button(page, "Send").click();
      await page.getByText("Thank you").waitFor();
      await button(page, "Close").click();
      await button(page, "Feedback").click();
      await field.waitFor();
      assert.equal(await field.inputValue(), "", "what was sent isn't kept");
    }));

  it("help: answers, stops when it's told to, and keeps the conversation when it's closed", () =>
    on("help", async (page) => {
      await button(page, "Open help").click();
      const field = page.getByRole("textbox", { name: "Your question" });
      await page.waitForFunction(() => document.activeElement?.tagName === "TEXTAREA");
      await field.fill("Can my accountant see everything?");
      await page.keyboard.press("Enter");
      const log = page.getByRole("log");
      await log.getByText("change nothing").waitFor();
      await button(page, "Send").waitFor();

      await field.fill("How do I change a reminder?");
      await page.keyboard.press("Enter");
      await button(page, "Stop").click();
      await log.getByText("Stopped.").waitFor();
      await page.waitForTimeout(1500);
      assert.equal(await log.getByText("rewrite any").count(), 0, "nothing comes after a stop");

      await page.keyboard.press("Escape");
      await page.getByRole("dialog", { name: "Help" }).waitFor({ state: "hidden" });
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("aria-label")), "Open help");
      await button(page, "Open help").click();
      await log.getByText("change nothing").waitFor();
    }));

  it("share: refuses what isn't an address, invites, changes and removes", () =>
    on("share", async (page) => {
      await button(page, "Share").click();
      const people = page.getByRole("list", { name: "Who can open it" }).getByRole("listitem");
      const field = page
        .getByRole("combobox", { name: "Invite by email" })
        .or(page.getByLabel("Invite by email"))
        .first();
      await field.fill("bea@example.com");
      await page.keyboard.press("Enter");
      await page.getByText("They’re already here").first().waitFor();
      await field.fill("ivo@example.com");
      await page.keyboard.press("Enter");
      await button(page, "Invite").click();
      await people.filter({ hasText: "ivo@example.com" }).waitFor();
      assert.equal(await people.count(), 5);
      assert.notEqual(await page.evaluate(() => document.activeElement?.tagName), "BODY");

      await page.getByRole("button", { name: /change it for Maya/ }).click();
      await page.getByRole("menuitemcheckbox", { name: "Can edit" }).click();
      // By its button: the menu says the same words while it closes.
      await page.getByRole("button", { name: "Can edit: change it for Maya" }).waitFor();
      await page.getByRole("menu").waitFor({ state: "hidden" });
      await page.getByRole("button", { name: /change it for Maya/ }).click();
      await page.getByRole("menuitem", { name: "Remove" }).click();
      await people.filter({ hasText: "Maya" }).waitFor({ state: "detached" });
      await page.waitForTimeout(400);
      assert.notEqual(await page.evaluate(() => document.activeElement?.tagName), "BODY");
      await button(page, "Copy link").click();
      await page.getByText("Copied").first().waitFor();
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), "https://example.com/menus/autumn");
    }));

  it("API keys: shows a key once, warns before it's lost, and revokes", () =>
    on("api-keys", async (page) => {
      const keys = page.getByRole("listitem");
      await button(page, "New key").click();
      await page.getByRole("textbox", { name: "Name" }).fill("Till");
      await page.keyboard.press("Enter");
      await page.getByRole("heading", { name: "Copy your key now" }).waitFor();
      await page.keyboard.press("Escape");
      await page.getByText("You haven’t copied it yet").waitFor();
      await button(page, "Copy the key").click();
      await page.waitForFunction(async () => (await navigator.clipboard.readText()).startsWith("sk_live_"));
      const secret = await page.evaluate(() => navigator.clipboard.readText());
      await button(page, "Done").click();
      await page.getByRole("dialog").waitFor({ state: "hidden" });
      assert.equal(await keys.count(), 4);
      assert.equal((await page.content()).includes(secret), false, "it's gone from the page");

      await button(page, "Revoke Till").click();
      await page.getByRole("dialog").getByRole("button", { name: "Revoke" }).click();
      await keys.filter({ hasText: "Till" }).waitFor({ state: "detached" });
      await page.getByRole("dialog").waitFor({ state: "hidden" });
      await page.waitForFunction(() => document.activeElement?.textContent === "API keys");
    }));

  it("getting started: opens the next as each is done, and goes", () =>
    on("getting-started", async (page) => {
      for (const [name, next] of [
        ["Connect it", "2 of 4 done"],
        ["Write one", "3 of 4 done"],
        ["Read it", "That was everything."],
      ]) {
        await button(page, name).click();
        await page.getByText(next).waitFor();
      }
      await button(page, "Done").click();
      await page.waitForFunction(() => (document.querySelector("section")?.parentElement?.clientHeight ?? 1) < 2);
    }));

  it("header: opens a menu from the keyboard, and as a page on a phone", () =>
    on("header", async (page) => {
      await button(page, "Product").focus();
      await page.keyboard.press("Enter");
      await page
        .getByRole("link", { name: /Reminders/ })
        .first()
        .waitFor();
      await page.keyboard.press("Escape");
      await page.setViewportSize({ width: 390, height: 780 });
      await button(page, "Open menu").click();
      await page.getByRole("link", { name: "Pricing" }).last().waitFor();
    }));
});
