import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

/** Until whatever opens or travels has got there. */
const landed = (page: Page): Promise<void> =>
  eventually(
    () =>
      page.evaluate(
        () =>
          !document.querySelector(".anwyn-combobox-flight") &&
          document.getAnimations().every((move) => move.playState !== "running"),
      ),
    "everything comes to rest",
  );

describe("combobox in a real browser", () => {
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

  async function open(width = 420, props = {}): Promise<{ page: Page; errors: () => string[] }> {
    const page = await browser.newPage({ viewport: { width, height: 700 } });
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "combobox", props, { width: width - 20, scrollIntoView: false });
    return { page, errors };
  }
  const row = (page: Page, name: string) => page.getByRole("option", { name });
  const tags = (page: Page): Promise<string[]> => page.locator(".anwyn-combobox-tag-words").allTextContents();

  it("types over what was chosen, once pressed", async () => {
    const { page } = await open(420, { one: true });
    const field = page.getByRole("combobox", { name: "What do you need?" });
    await field.hover();
    await field.click();
    await page.keyboard.type("map");
    assert.equal(await field.inputValue(), "map");
    await page.keyboard.press("Enter");
    assert.equal(await field.inputValue(), "Map");
    await page.close();
  });

  it("opens under the field at its width, and picks with the mouse", async () => {
    const { page, errors } = await open();
    const field = page.locator(".anwyn-combobox-field");
    await field.hover();
    await field.click();
    await landed(page);
    const over = await field.boundingBox();
    const pop = await page.locator(".anwyn-combobox-pop").boundingBox();
    assert.ok(over && pop);
    assert.ok(Math.abs(pop.width - over.width) < 1);
    assert.ok(Math.abs(pop.y - (over.y + over.height + 6)) < 1);
    for (const name of ["Map", "Dog bed", "Cot"]) {
      await row(page, name).hover();
      await row(page, name).click();
    }
    await landed(page);
    assert.deepEqual(await tags(page), ["Map", "Dog bed", "Cot"]);
    assert.equal(await page.getByRole("listbox").count(), 1);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("works from the keyboard, and follows the field as it grows", async () => {
    const { page, errors } = await open(320);
    const input = page.getByRole("combobox");
    // Near the top, where there is room for the list below.
    await input.evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - 60));
    await input.focus();
    for (const text of ["boo", "lunch", "binoc"]) {
      await page.keyboard.type(text);
      await page.keyboard.press("Enter");
    }
    await landed(page);
    assert.deepEqual(await tags(page), ["Walking boots", "Packed lunch", "Binoculars"]);
    const over = await page.locator(".anwyn-combobox-field").boundingBox();
    const pop = await page.locator(".anwyn-combobox-pop").boundingBox();
    assert.ok(over && pop && over.height > 70);
    assert.ok(Math.abs(pop.y - (over.y + over.height + 6)) < 1);
    await page.keyboard.press("Escape");
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Backspace");
    await landed(page);
    assert.deepEqual(await tags(page), ["Walking boots", "Packed lunch"]);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("keeps to its side of the field while typing makes it shorter", async () => {
    const { page, errors } = await open();
    const input = page.getByRole("combobox");
    await input.evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().bottom - window.innerHeight + 120));
    await page.locator(".anwyn-combobox-field").click();
    await landed(page);
    const isAbove = async (): Promise<boolean> => {
      const over = await page.locator(".anwyn-combobox-field").boundingBox();
      const pop = await page.locator(".anwyn-combobox-pop").boundingBox();
      assert.ok(over && pop);
      return Math.abs(pop.y + pop.height + 6 - over.y) < 1;
    };
    assert.equal(await isAbove(), true);
    await page.keyboard.type("bino");
    await landed(page);
    assert.equal(await page.getByRole("option").count(), 1);
    assert.equal(await isAbove(), true);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("sends the word from its row to its tag", async () => {
    const { page, errors } = await open();
    await page.locator(".anwyn-combobox-field").click();
    await landed(page);
    await page.evaluate(() => {
      const seen = window as unknown as { flights: number };
      seen.flights = 0;
      new MutationObserver((changes) => {
        for (const { addedNodes } of changes)
          for (const node of addedNodes)
            if (node instanceof Element && node.classList.contains("anwyn-combobox-flight")) seen.flights += 1;
      }).observe(document.body, { childList: true, subtree: true });
    });
    await row(page, "Binoculars").hover();
    await row(page, "Binoculars").click();
    // Counted as it leaves: it is over before a slow machine could look.
    assert.equal(await page.evaluate(() => (window as unknown as { flights: number }).flights), 1);
    await landed(page);
    assert.equal(await page.locator(".anwyn-combobox-flight").count(), 0);
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
