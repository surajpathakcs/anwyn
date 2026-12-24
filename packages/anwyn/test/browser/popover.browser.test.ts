import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Locator, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("popover in a real browser", () => {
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

  async function open(
    props: Record<string, unknown> = {},
    reducedMotion = false,
  ): Promise<{ page: Page; errors: () => string[] }> {
    const page = await browser.newPage({ viewport: { width: 700, height: 600 } });
    const errors = watchErrors(page);
    await openHarness(page, server.url, { reducedMotion });
    await mount(page, "popover", props);
    return { page, errors };
  }
  const button = (page: Page, name: string): Locator => page.getByRole("button", { name, exact: true });
  const panel = (page: Page, name = "Rates"): Locator => page.getByRole("dialog", { name, exact: true });
  const isFocused = (at: Locator): Promise<boolean> => at.evaluate((el) => el === document.activeElement);
  const gone = (page: Page, name?: string): Promise<void> => panel(page, name).waitFor({ state: "hidden" });
  const isStill = (page: Page): Promise<boolean> =>
    page.evaluate(() =>
      [...document.querySelectorAll(".anwyn-popover-shell")].every((el) => el.getAnimations().length === 0),
    );

  it("opens under its button out of a box that clips, and follows it as the page scrolls", async () => {
    const { page, errors } = await open({ down: 60 });
    await button(page, "Rates").hover();
    await button(page, "Rates").click();
    await panel(page).waitFor();
    await eventually(() => isStill(page), "the panel is still");
    const gap = async (): Promise<number> => {
      const [from, to] = [await button(page, "Rates").boundingBox(), await panel(page).boundingBox()];
      assert.ok(from && to);
      return Math.round(to.y - from.y - from.height);
    };
    assert.equal(await gap(), 8);
    await page.evaluate(() => window.scrollBy(0, 30));
    await eventually(async () => (await gap()) === 8, "it followed");
    // In sight all over, and on top.
    const done = button(page, "Done");
    await done.click();
    await gone(page);
    assert.equal(await isFocused(button(page, "Rates")), true);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("goes on after its button with Tab, and Escape closes only the innermost", async () => {
    const { page } = await open();
    await button(page, "Rates").focus();
    await page.keyboard.press("Enter");
    await panel(page).waitFor();
    assert.equal(await isFocused(page.getByLabel("Note")), true);

    await button(page, "Why?").focus();
    await page.keyboard.press("Enter");
    await panel(page, "Why").waitFor();
    await page.keyboard.press("Escape");
    await gone(page, "Why");
    assert.equal(await isFocused(button(page, "Why?")), true);

    // A list and a dialog inside have their Escape first.
    await page.getByRole("combobox").focus();
    await page.keyboard.press("Enter");
    await page.getByRole("listbox").waitFor();
    await page.keyboard.press("Escape");
    await page.getByRole("listbox").waitFor({ state: "hidden" });
    await button(page, "Ask").click();
    await panel(page, "Really?").waitFor();
    await page.keyboard.press("Escape");
    await gone(page, "Really?");
    assert.equal(await panel(page).isVisible(), true);

    await button(page, "Done").focus();
    await page.keyboard.press("Tab");
    assert.equal(await isFocused(button(page, "After")), true);
    await gone(page);
    await page.close();
  });

  it("closes both on two quick Escapes, the inner one still on its way out", async () => {
    const { page } = await open();
    await button(page, "Rates").focus();
    await page.keyboard.press("Enter");
    await button(page, "Why?").focus();
    await page.keyboard.press("Enter");
    await panel(page, "Why").waitFor();
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await gone(page, "Why");
    await gone(page);
    assert.equal(await isFocused(button(page, "Rates")), true);
    await page.close();
  });

  it("closes both on a press outside, which still does its work", async () => {
    const { page } = await open();
    await page.evaluate(() => window.scrollTo(0, 0));
    await button(page, "Rates").click();
    await button(page, "Why?").click();
    await panel(page, "Why").waitFor();
    // The panel lies over the button after it, so press the one before.
    await button(page, "Before").hover();
    await button(page, "Before").click();
    await gone(page, "Why");
    await gone(page);
    assert.equal(await isFocused(button(page, "Before")), true);
    assert.equal(await page.locator("[data-heard]").textContent(), "open,closed");
    await page.close();
  });

  it("scrolls inside when it's taller than its room, and never leaves the window", async () => {
    const { page } = await open({ lines: 40, side: "right" }, true);
    await button(page, "Rates").click();
    const box = await panel(page).boundingBox();
    assert.ok(box && box.y >= 8 && box.y + box.height <= 592 && box.x + box.width <= 692);
    assert.equal(await panel(page).evaluate((el) => el.scrollHeight > el.clientHeight), true);
    await page.close();
  });

  it("opens under a resting mouse, and lets it cross the gap", async () => {
    const { page } = await open({ openOn: "hover" });
    await button(page, "Rates").hover();
    await panel(page).waitFor();
    await eventually(() => isStill(page), "the panel is still");
    const box = await button(page, "Rates").boundingBox();
    assert.ok(box);
    await page.mouse.move(box.x + 10, box.y + box.height + 4);
    await page.waitForTimeout(400); // longer than it forgives a mouse that has left
    assert.equal(await panel(page).isVisible(), true);
    await button(page, "Before").hover();
    await gone(page);
    await page.close();
  });
});
