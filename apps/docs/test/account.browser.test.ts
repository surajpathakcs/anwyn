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

/** Not Next's own advice, which it writes among the errors while developing. */
const isOurs = (error: string): boolean => !error.includes("instant navigation");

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
  /** Once they're in, people land in the app. These pages have settings of their own. */
  const toSettings = async (page: Page): Promise<void> => {
    await page.waitForURL(/\/starter\/app$/);
    await page.goto(`${account}/settings`);
    await page.getByRole("heading", { name: "Profile" }).waitFor();
  };
  const firstSteps = async (page: Page): Promise<void> => {
    await page.getByRole("textbox", { name: "Your name" }).fill("Robin Hale");
    await press(page, /^Continue$/);
    await page.getByRole("textbox", { name: "Company name" }).fill("Farland Studio");
    await press(page, /^Continue$/);
    await press(page, /later/);
    await press(page, /14 days/);
    await press(page, "Open Farland Studio");
    await toSettings(page);
  };
  const settle = async (page: Page): Promise<void> => {
    await signIn(page);
    await firstSteps(page);
  };
  /** Switches on something that goes wrong. */
  const spoil = async (page: Page, name: string): Promise<void> => {
    // By key, as Next's own badge can lie over the button while developing.
    await page
      .getByRole("button", { name: /Try what goes wrong/ })
      .last()
      .press("Enter");
    await page.getByRole("switch", { name }).check({ force: true });
    await page.keyboard.press("Escape");
  };

  it("takes a new person from an email address to their own settings", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await settle(page);
    assert.equal(await page.getByRole("textbox", { name: "Your name" }).last().inputValue(), "Robin Hale");
    assert.deepEqual(errors().filter(isOurs), []);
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

  const field = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true }).last();
  /** Changes what the pretend backend holds, then opens a page. */
  const put = async (page: Page, change: object, path: string): Promise<void> => {
    await page.evaluate((more) => {
      const kept = JSON.parse(localStorage.getItem("account-demo") ?? "{}") as object;
      localStorage.setItem("account-demo", JSON.stringify({ ...kept, ...more }));
    }, change);
    await page.goto(`${account}${path}`);
  };
  const soon = new Date(Date.now() + 9 * 86_400_000).toISOString().slice(0, 10);
  const billing = (status: string) => ({
    billing: {
      plan: "team",
      every: "month",
      status,
      until: soon,
      card: status === "trial" ? null : { brand: "Visa", last4: "4242", expires: "08/29" },
      invoices: [],
    },
  });
  const mate = (id: string, name: string) => ({
    id,
    name,
    email: `${id}@farland.test`,
    role: "member",
    seen: "2026-12-01T10:00:00.000Z",
  });
  /** What the keyboard is on. */
  const focused = (page: Page) => page.evaluate(() => document.activeElement?.textContent ?? "");

  it("lets the only owner go once someone else is one, and says so before asking them to type anything", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await settle(page);
    await put(page, { members: [mate("isla", "Isla Reid"), mate("tomas", "Tomas Berg")] }, "/settings");
    await press(page, "Delete my account");
    const first = page.getByRole("dialog", { name: "Make someone else an owner first" });
    await first.waitFor();
    assert.equal(await first.getByRole("textbox").count(), 0);
    await first.getByRole("link", { name: "Go to your team" }).click();
    await page.getByRole("combobox", { name: "Role of Isla Reid" }).click();
    await page.getByRole("option", { name: "Owner" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Cancel" }).click();
    await page.getByRole("alertdialog").waitFor({ state: "detached" });
    await page.getByRole("combobox", { name: "Role of Isla Reid" }).filter({ hasText: "Member" }).click();
    await page.getByRole("option", { name: "Owner" }).click();
    await page.waitForTimeout(600);
    await page.getByRole("alertdialog").getByRole("button", { name: "Make them an owner" }).click();
    await page.getByText("Isla Reid is an owner now").first().waitFor();
    await page.goto(`${account}/settings`);
    await press(page, "Delete my account");
    const sure = page.getByRole("dialog", { name: "Delete your account?" });
    await sure.getByText("Your work in Farland Studio").waitFor();
    await field(page, "Type your email to confirm").fill("robin@farland.test");
    await press(page, "Delete it for good");
    await page.getByRole("dialog", { name: "Goodbye, and thank you" }).waitFor();
    assert.deepEqual(errors().filter(isOurs), []);
    await page.close();
  });

  it("keeps the keyboard's place in a list when a row goes", async () => {
    const page = await browser.newPage();
    await settle(page);
    const invites = ["ann@x.test", "ben@x.test"].map((email) => ({
      ...{ id: email, email, role: "member" },
      ...{ sent: "2026-12-01T10:00:00.000Z", expires: new Date(Date.now() + 6 * 86_400_000).toISOString() },
    }));
    await put(page, { members: [mate("isla", "Isla Reid"), mate("tomas", "Tomas Berg")], invites }, "/settings/team");
    const remove = async (name: string): Promise<void> => {
      await page.getByRole("button", { name: `Remove ${name}` }).focus();
      await page.keyboard.press("Enter");
      await page.waitForTimeout(700);
      await page.getByRole("alertdialog").getByRole("button", { name: "Remove", exact: true }).press("Enter");
      await page.getByRole("button", { name: `Remove ${name}` }).waitFor({ state: "detached" });
    };
    await remove("Isla Reid");
    assert.match(await focused(page), /^T?B?Tomas Berg/);
    await remove("Tomas Berg");
    assert.match(await focused(page), /Robin Hale/);
    for (const [email, next] of [
      ["ann@x.test", /^ben@x\.test/],
      ["ben@x.test", /Who is here/],
    ] as const) {
      const back = page.getByRole("button", { name: `Take back the invite to ${email}` });
      await back.focus();
      await page.keyboard.press("Enter");
      await back.waitFor({ state: "detached" });
      await page.waitForTimeout(50);
      assert.match(await focused(page), next);
    }
    await page.close();
  });

  it("offers no card and no cancelling in a trial, and shows a plan that is overdue and ending as both", async () => {
    const page = await browser.newPage();
    await settle(page);
    await put(page, billing("trial"), "/settings/billing");
    await page.getByText("Choose a plan to carry on.").waitFor();
    assert.deepEqual(await page.getByRole("button", { name: /card|cancel|end the trial/i }).allTextContents(), []);
    await put(page, billing("past-due"), "/settings/billing");
    await press(page, "Cancel the plan");
    const dialog = page.getByRole("dialog", { name: "Cancel Team?" });
    await dialog.getByText("may still be tried until then").waitFor();
    assert.equal(await dialog.getByText("You won't be charged again").count(), 0);
    await dialog.getByRole("button", { name: "Cancel the plan" }).click();
    await page.getByRole("button", { name: "Keep my plan" }).waitFor();
    await page.getByText("Payment failed", { exact: true }).waitFor();
    await page.getByText("Ending", { exact: true }).waitFor();
    // The dialog has one too, until it has gone.
    await dialog.waitFor({ state: "hidden" });
    assert.equal(await page.getByRole("button", { name: "Cancel the plan" }).count(), 0);
    await page.close();
  });

  it("says it doesn't know when the answer to a change of plan is lost", async () => {
    const page = await browser.newPage();
    await settle(page);
    await put(page, billing("active"), "/plans");
    await page.getByText("Your plan", { exact: true }).waitFor();
    await spoil(page, "The connection drops");
    await press(page, "Choose Studio");
    await page.getByText("We didn't hear back").waitFor();
    assert.equal(await page.getByText("Nothing has been charged").count(), 0);
    await page.getByRole("link", { name: "Look at billing" }).waitFor();
    await page.close();
  });

  it("says why no code was sent to sign in again, and doesn't offer another", async () => {
    const page = await browser.newPage();
    await settle(page);
    await page.getByText("You're here").first().waitFor();
    await spoil(page, "Too many codes are asked for");
    await spoil(page, "The session ends");
    await field(page, "Your name").fill("Robin H.");
    await press(page, "Save");
    const dialog = page.getByRole("dialog", { name: /signed out/i });
    await dialog.getByText("That's a lot of codes. Use the newest, or wait an hour.").waitFor();
    assert.equal(await dialog.getByText("Check your connection").count(), 0);
    assert.equal(await dialog.getByRole("button", { name: /again|new code/i }).count(), 0);
    await page.close();
  });

  const secret = "seven grey herons at dusk";
  /** Gives the person who is signed in their first password. */
  const choosePassword = async (page: Page): Promise<void> => {
    await press(page, /Choose one/);
    await field(page, "New password").fill(secret);
    await press(page, "Save password");
    await page.getByText("You can sign in with your password now").first().waitFor();
    await page.getByRole("button", { name: /Change your password/ }).waitFor();
  };
  const leave = async (page: Page): Promise<void> => {
    await page.getByRole("button", { name: "Sign out", exact: true }).first().click();
    await page.getByRole("button", { name: "Use a password instead" }).waitFor();
  };

  it("turns away a wrong password, and lets the right one in", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await settle(page);
    await press(page, /Choose one/);
    await field(page, "New password").fill("123456789012345");
    await press(page, "Save password");
    await page
      .getByText(/a stranger would try/)
      .first()
      .waitFor();
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    await choosePassword(page);
    await leave(page);
    await press(page, "Use a password instead");
    await field(page, "Email").fill("robin@farland.test");
    await field(page, "Password").fill("not this one at all");
    await page.keyboard.press("Enter");
    await page.getByText("don't go together").first().waitFor();
    assert.equal(await field(page, "Password").evaluate((input) => input === document.activeElement), true);
    await field(page, "Password").fill(secret);
    await page.keyboard.press("Enter");
    await toSettings(page);
    await press(page, /Change your password/);
    await field(page, "Password now").waitFor();
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("name")), "current");
    await page.keyboard.press("Escape");
    // What was typed doesn't wait there for whoever comes next.
    await leave(page);
    await press(page, "Use a password instead");
    assert.equal(await field(page, "Password").inputValue(), "");
    assert.deepEqual(errors().filter(isOurs), []);
    await page.close();
  });

  it("lists passkeys, shows them again after a reset, and removes one", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await settle(page);
    await press(page, "Add a passkey");
    const remove = page.getByRole("button", { name: "Remove passkey: This browser" });
    await remove.waitFor();
    await choosePassword(page);
    await leave(page);
    await press(page, "Use a password instead");
    await field(page, "Email").fill("robin@farland.test");
    await press(page, /forgotten/);
    await press(page, "Email me a link");
    await press(page, "Open it");
    await field(page, "New password").fill("a kettle, a lamp, a door");
    await press(page, "Save and sign in");
    await page.getByText("Your passkeys still work").waitFor();
    await remove.click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Remove", exact: true }).click();
    await remove.waitFor({ state: "detached" });
    // The only row has gone, and the keyboard is still on the page.
    assert.equal(await page.evaluate(() => document.activeElement?.tagName), "MAIN");
    await press(page, /^Go to/);
    await toSettings(page);
    await page.getByText("You're here").first().waitFor();
    assert.equal(await remove.count(), 0);
    assert.deepEqual(errors().filter(isOurs), []);
    await page.close();
  });

  it("keeps the bill to the owner", async () => {
    const page = await browser.newPage();
    await signIn(page);
    await page.getByRole("textbox", { name: "Your name" }).waitFor();
    await page.goto(`${account}/join?invite=welcome`);
    await press(page, /^Join/);
    await page.waitForURL(/\/starter\/app$/);
    await page.goto(`${account}/settings/billing`);
    await page.getByText("belong to the owner").waitFor();
    assert.equal(await page.getByRole("heading", { name: "Card" }).count(), 0);
    await page.goto(`${account}/plans`);
    await page.getByText("Only an owner can change the plan").waitFor();
    assert.equal(await page.getByRole("button", { name: "Choose Studio" }).isDisabled(), true);
    await page.close();
  });

  it("takes someone from a forgotten password to signed in, by a link that works once", async () => {
    const page = await browser.newPage();
    await settle(page);
    await choosePassword(page);
    await leave(page);
    await press(page, "Use a password instead");
    await field(page, "Email").fill("robin@farland.test");
    await press(page, /forgotten/);
    await press(page, "Email me a link");
    await page.getByRole("heading", { name: "Look in your email" }).waitFor();
    await press(page, "Open it");
    await page.getByRole("heading", { name: "Choose a new password" }).waitFor();
    assert.equal(await page.locator('meta[name="referrer"]').getAttribute("content"), "no-referrer");
    const link = page.url();
    await field(page, "New password").fill("a kettle, a lamp, a door");
    await press(page, "Save and sign in");
    await page.getByRole("heading", { name: "Your password is changed" }).waitFor();
    await press(page, /^Go to/);
    await toSettings(page);
    await page.goto(link);
    await page.getByRole("heading", { name: "This link has been used" }).waitFor();
    await press(page, "Send a new link");
    await page.getByRole("heading", { name: "Forgotten your password?" }).waitFor();
    await page.close();
  });

  it("goes to the page they were after once they're in, and never to another site", async () => {
    const page = await browser.newPage();
    const after = "/templates/starter/app/invoices?state=late";
    const door = (next: string) => `${account}?next=${encodeURIComponent(next)}`;
    const codeIn = async (): Promise<void> => {
      await field(page, "Email").fill("robin@farland.test");
      await press(page, /^Continue$/);
      await press(page, "Use it");
    };
    await page.goto(door(after));
    await codeIn();
    // New here: the first steps come before anything else.
    await page.waitForURL(/account\/welcome$/);
    await firstSteps(page);
    await choosePassword(page);
    await leave(page);
    await page.goto(door(after));
    await codeIn();
    await page.waitForURL(`${site}${after}`);
    await page.goto(`${account}/settings`);
    await leave(page);
    await page.goto(door("//evil.test/templates/starter/app"));
    await press(page, "Use a password instead");
    await field(page, "Email").fill("robin@farland.test");
    await field(page, "Password").fill(secret);
    await page.keyboard.press("Enter");
    await page.waitForURL(`${site}/templates/starter/app`);
    await page.close();
  });

  it("changes the email with a code sent to the new one, after making sure it's still them", async () => {
    const page = await browser.newPage();
    await settle(page);
    await page.getByText("You're here").first().waitFor();
    await spoil(page, "They signed in too long ago");
    await press(page, /Change your email/);
    await field(page, "New email").fill("robin@new.test");
    await press(page, "Send a code there");
    const sure = page.getByRole("dialog", { name: "Is it still you?" });
    await sure.waitFor();
    await press(page, "Use it");
    await sure.waitFor({ state: "hidden" });
    await page.getByText("Type the code from that email").waitFor();
    await press(page, "Use it");
    await page.getByText("Your email is changed").first().waitFor();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    await page.reload();
    await page.getByText("robin@new.test").first().waitFor();
    await page.close();
  });
});
