import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("fields in a real browser", () => {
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

  const open = async (width?: number): Promise<{ page: Page; errors: () => string[] }> => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "fields", {}, width ? { width } : undefined);
    return { page, errors };
  };

  it("the text area grows with its words, up to its most, and shrinks back", async () => {
    const { page, errors } = await open();
    const area = page.getByRole("textbox", { name: "Anything we should know?" });
    const height = (): Promise<number> => area.evaluate((el: HTMLElement) => el.offsetHeight);
    const rest = await height();
    await area.hover();
    await area.click();
    await page.keyboard.type("one\ntwo\nthree\nfour\nfive");
    const line = rest / 3;
    await eventually(async () => Math.abs((await height()) - line * 5) < 2, "five lines");
    await page.keyboard.type("\nsix\nseven\neight");
    await eventually(async () => Math.abs((await height()) - line * 6) < 2, "no more than six");
    await page.keyboard.press("Control+a");
    await page.keyboard.press("Backspace");
    await eventually(async () => Math.abs((await height()) - rest) < 2, "back to three");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("a number: a held button repeats, and a drag on the label turns it", async () => {
    const { page, errors } = await open();
    const nights = page.getByRole("spinbutton", { name: "Nights" });
    const more = page.getByRole("button", { name: "More" }).nth(1);
    await more.hover();
    await page.mouse.down();
    await eventually(async () => Number(await nights.inputValue()) >= 6, "repeating");
    await page.mouse.up();
    const held = Number(await nights.inputValue());
    const box = await page.locator("label", { hasText: "Nights" }).boundingBox();
    assert.ok(box);
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + 4, y);
    await page.mouse.down();
    await page.mouse.move(box.x + 4 + 41, y, { steps: 6 });
    await page.mouse.up();
    assert.equal(await nights.inputValue(), String(held + 5));
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("a number: typed and tidied by the keyboard, and nothing spills at 320 px", async () => {
    const { page, errors } = await open(320);
    const guests = page.getByRole("spinbutton", { name: "Guests" });
    await guests.hover();
    await guests.click();
    await page.keyboard.press("Control+a");
    await page.keyboard.type("40");
    await page.keyboard.press("Enter");
    assert.equal(await guests.inputValue(), "6");
    await page.keyboard.press("ArrowDown");
    assert.equal(await page.locator('input[type="hidden"][name="guests"]').inputValue(), "5");
    assert.equal(await page.locator("form").evaluate((el) => el.scrollWidth <= el.clientWidth), true);
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
