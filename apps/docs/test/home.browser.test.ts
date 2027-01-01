// The landing page's running parts, against the built site. Run `npm run build` first, or set SITE to one that's running.
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { createRequire } from "node:module";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { pieces } from "../content/pieces";
import { eventually, launch, watchErrors } from "../../../packages/anwyn/test/browser/helpers";

const PORT = 3472;
const site = process.env.SITE ?? `http://localhost:${PORT}`;

/** Waits until what is there is what should be, and says what was there instead if it never is. */
async function settlesOn(read: () => Promise<string>, wanted: string): Promise<void> {
  await eventually(async () => (await read()) === wanted, wanted).catch(() => undefined);
  assert.equal(await read(), wanted);
}

/** The page is there before React is, and a press in between is lost. */
const awake = (page: Page, element: string) =>
  page.waitForFunction((selector) => {
    const found = document.querySelector(selector);
    return found !== null && Object.keys(found).some((key) => key.startsWith("__reactProps"));
  }, element);
const row = '[aria-label="Parts of the site"] button';

/** Waits until nothing has scrolled or changed height for a quarter of a second. */
const atRest = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        let last = "";
        let since = performance.now();
        const timer = setInterval(() => {
          const frame = document.querySelector("[data-site]");
          const now = [scrollY, document.body.offsetHeight, frame?.scrollTop, frame?.scrollHeight].join();
          if (now !== last) since = performance.now();
          last = now;
          if (performance.now() - since < 250) return;
          clearInterval(timer);
          resolve();
        }, 16);
      }),
  );

describe("the landing page", () => {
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

  it("lays the components in a heap that can be used, and another when asked, for whoever wants less motion", async () => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
    const page = await context.newPage();
    const errors = watchErrors(page);
    await page.goto(site);
    const hero = page.getByRole("group", { name: "Some of the components" });
    const heap = () =>
      hero.evaluate((room) => [...room.children].map((el) => (el as HTMLElement).style.transform).join());
    await eventually(async () => (await heap()).includes("rotate"), "they lie in a heap");
    const out = await hero.evaluate((room) => {
      const { left, right, bottom } = room.getBoundingClientRect();
      return [...room.children].filter((el) => {
        const box = el.getBoundingClientRect();
        return box.left < left - 3 || box.right > right + 3 || box.bottom > bottom + 3;
      }).length;
    });
    assert.equal(out, 0, "every one of them is in the room");
    await hero.getByRole("radio", { name: "14:00" }).click();
    await hero.getByRole("button", { name: "Book 14:00" }).waitFor();
    const first = await heap();
    await hero
      .getByText("Slide to drop it all again")
      .locator("xpath=ancestor-or-self::*[.//button][1]")
      .getByRole("button")
      .focus();
    await page.keyboard.press("Enter");
    await eventually(async () => (await heap()) !== first, "they lie another way");
    assert.deepEqual(errors(), []);
    await context.close();
  });

  it("keeps the code in sight of whoever signs in, and its steps follow them", async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = watchErrors(page);
    await page.goto(site);
    // It loads once it's near.
    await page.getByRole("heading", { name: "Then the product behind it" }).scrollIntoViewIfNeeded();
    const flow = page.frameLocator('iframe[title$="running"]');
    await flow.getByRole("textbox", { name: "Email" }).fill("robin@farland.test");
    await flow.getByRole("button", { name: /^Continue$/ }).click();
    // This fails when our header lies over it.
    await flow.getByRole("button", { name: "Use it" }).click({ timeout: 8000 });
    await page.locator('[aria-current="step"]', { hasText: "Set up" }).waitFor();
    // The rest of the way by hand, to a page inside the app.
    await flow.getByRole("textbox", { name: "Your name" }).fill("Robin Hale");
    await flow.getByRole("button", { name: /^Continue$/ }).click();
    await flow.getByRole("textbox", { name: "Company name" }).fill("Farland Studio");
    await flow.getByRole("button", { name: /^Continue$/ }).click();
    await flow.getByRole("button", { name: /later/ }).click();
    await flow.getByRole("button", { name: /14 days/ }).click();
    await flow.getByRole("button", { name: "Open Farland Studio" }).click();
    await page.locator('[aria-current="step"]', { hasText: "Your app" }).waitFor();
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("shows a problem that's chosen on a phone, though it's under the list", async () => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(site);
    await awake(page, "button[aria-pressed]");
    await page.getByRole("button", { name: /^The wrong person/ }).click();
    await page
      .frameLocator('iframe[title^="The wrong person"]')
      .getByRole("heading", { name: /someone else/ })
      .waitFor();
    const seen = () =>
      page.locator('iframe[title^="The wrong person"]').evaluate((frame) => {
        const { top, bottom } = frame.getBoundingClientRect();
        return top >= 0 && bottom <= innerHeight;
      });
    await eventually(seen, "all of it is on the screen", 5000);
    await page.close();
  });

  it("breaks every part when the server is down, keeps what was typed, and mends on a second try", async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const errors = watchErrors(page);
    await page.goto(site);
    await awake(page, '[aria-label="Components at work"] input');
    const wall = page.getByRole("region", { name: "Components at work" });
    await wall.getByRole("cell", { name: "Westgate Wellbeing" }).waitFor();
    await wall.getByRole("textbox", { name: "Business" }).fill("Moss & Co");
    const down = wall.getByRole("radio", { name: "Down" });
    await down.click();
    for (const words of [
      "Some rows didn't load",
      "That didn't send. Please try again.",
      "Revenue didn’t load",
      "Not sent.",
    ])
      await wall.getByText(words).first().waitFor();
    assert.ok(await down.evaluate((el) => el === document.activeElement), "the keyboard is still on the switch");
    assert.equal(await wall.getByRole("textbox", { name: "Business" }).inputValue(), "Moss & Co");
    while ((await wall.getByRole("button", { name: "Try again" }).count()) > 0) {
      const left = await wall.getByRole("button", { name: "Try again" }).count();
      await wall.getByRole("button", { name: "Try again" }).first().click();
      await eventually(
        async () => (await wall.getByRole("button", { name: "Try again" }).count()) < left,
        "one more part works",
      );
    }
    await wall.getByRole("cell", { name: "Westgate Wellbeing" }).waitFor();
    await wall.getByText("£9,497").first().waitFor();
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("puts a site together: parts are moved, removed, brought back and added, and the code follows", async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const errors = watchErrors(page);
    await page.goto(site);
    await awake(page, row);
    await page.getByRole("heading", { name: "Put a site together" }).scrollIntoViewIfNeeded();
    const list = page.getByRole("list", { name: "Parts of the site" });
    const drawn = () =>
      page.locator("[data-part]").evaluateAll((all) => all.map((part) => part.getAttribute("data-part")).join());
    const becomes = (parts: string) => settlesOn(drawn, parts);
    /** The part is at the top of the frame, or as near as the end of the site lets it. */
    const showing = (part: string) =>
      eventually(
        () =>
          page.locator("[data-site]").evaluate((frame, slug) => {
            const { top, bottom } = frame.querySelector(`[data-part="${slug}"]`)?.getBoundingClientRect() ?? {};
            const box = frame.getBoundingClientRect();
            return (
              top !== undefined &&
              bottom !== undefined &&
              bottom - top > 50 &&
              top < box.bottom - 50 &&
              bottom > box.top + 50
            );
          }, part),
        `${part} is in sight`,
      );

    await becomes("header,hero-product,features-scroll,pricing,quotes,questions,footer");
    await list.getByRole("button", { name: "Move Features", exact: true }).focus();
    for (const key of ["Space", "ArrowUp", "ArrowUp", "Space"]) await page.keyboard.press(key);
    await becomes("features-scroll,header,hero-product,pricing,quotes,questions,footer");
    await showing("features-scroll");

    await list.getByRole("button", { name: "Remove Pricing" }).click();
    await becomes("features-scroll,header,hero-product,quotes,questions,footer");
    await page.getByRole("button", { name: "Undo" }).click();
    await becomes("features-scroll,header,hero-product,pricing,quotes,questions,footer");

    // A menu closes when its button moves, so the page comes to rest first.
    const add = page.getByRole("button", { name: "Add a part" });
    await add.scrollIntoViewIfNeeded();
    await atRest(page);
    await add.click();
    await page.getByRole("menuitem", { name: "Contact" }).click();
    // The footer stays last.
    await becomes("features-scroll,header,hero-product,pricing,quotes,questions,contact,footer");
    await showing("contact");

    await page.getByRole("button", { name: "Get the code" }).click();
    const code = page.getByRole("region", { name: "The code of this site" });
    await code.getByText("section-contact.json").first().waitFor();
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("opens the full composer on what was put together, which then keeps the address up to date", async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const errors = watchErrors(page);
    await page.goto(site);
    const list = page.getByRole("list", { name: "Parts of the site" });
    const names = () => list.getByRole("listitem").allInnerTexts();
    const becomes = (parts: string) => settlesOn(async () => (await names()).join(), parts);
    const addressIs = (query: string) => settlesOn(() => page.evaluate(() => location.search), query);

    await awake(page, row);
    const moss = page.getByRole("button", { name: "Moss" });
    const full = page.getByRole("link", { name: "Use it full size" });
    await moss.click();
    await list.getByRole("button", { name: "Remove Features" }).click();
    const made = "?parts=header.hero-product.pricing.quotes.questions.footer&look=moss";
    await settlesOn(async () => (await full.getAttribute("href")) ?? "", `/composer${made}`);
    await full.click();
    await page.waitForURL("**/composer?*");
    await page.getByRole("heading", { level: 1, name: "Composer" }).waitFor();
    await becomes("Header,Hero, your product,Pricing,Quotes,Questions,Footer");
    await addressIs(made);
    assert.equal(await moss.getAttribute("aria-pressed"), "true");

    const removed = async () => {
      await list.getByRole("button", { name: "Remove Pricing" }).click();
      await addressIs("?parts=header.hero-product.quotes.questions.footer&look=moss");
    };
    await removed();
    // Out and in again: Next has kept the page as it was left, but the link is what counts.
    await page.goBack();
    await full.click();
    await page.waitForURL("**/composer?*");
    await becomes("Header,Hero, your product,Pricing,Quotes,Questions,Footer");

    await removed();
    await page.reload();
    await becomes("Header,Hero, your product,Quotes,Questions,Footer");

    // What an address gets wrong is left out, and nothing jumps: the page arrives with the right parts in it.
    const html = await (await page.request.get(`${site}/composer?parts=pricing.nonsense.pricing.quotes`)).text();
    assert.match(html, /Move Pricing[\s\S]*Move Quotes/);
    assert.doesNotMatch(html, /Move Header/);
    await page.goto(`${site}/composer?parts=pricing.nonsense.pricing.quotes&look=neon`);
    await awake(page, row);
    await becomes("Pricing,Quotes");
    await list.getByRole("button", { name: "Remove Quotes" }).click();
    await addressIs("?parts=pricing");
    // A part that has yet to load leaves the rest on the screen, and the focus where it was.
    await page.getByRole("button", { name: "Add a part" }).click();
    await page.getByRole("menuitem", { name: "Quotes" }).click();
    await becomes("Pricing,Quotes");
    await settlesOn(() => page.evaluate(() => document.activeElement?.textContent ?? ""), "Add a part");
    await page.goto(`${site}/composer`);
    await becomes("Header,Hero, your product,Features,Pricing,Quotes,Questions,Footer");
    await addressIs("");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("has a link to every component, on a phone too", async () => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(site);
    await page.locator("summary", { hasText: "Forms" }).click();
    await page.getByRole("link", { name: "Date picker" }).last().waitFor();
    assert.equal(await page.locator("details a").count(), pieces.length);
    await page.close();
  });
});
