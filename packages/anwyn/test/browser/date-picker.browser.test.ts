import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { framesDuring, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const opener = (page: Page, name: string) => page.getByRole("button", { name: `Choose date: ${name}` });
const day = (page: Page, date: string) => page.getByRole("button", { name: new RegExp(`\\b${date} 2027`) });
const gone = (page: Page) => page.getByRole("dialog").waitFor({ state: "detached" });
const focused = (page: Page) => page.evaluate(() => document.activeElement?.getAttribute("data-anwyn-day"));

describe("date picker in a real browser", () => {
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

  it("chooses a stay with the mouse, the band following, and sends it", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "date-picker");
    await opener(page, "Stay").hover();
    await opener(page, "Stay").click();
    await day(page, "5 January").hover();
    await day(page, "5 January").click();
    await day(page, "8 January").hover();
    assert.equal(await page.locator(".anwyn-date-band:not([data-anwyn-none])").count(), 1);
    await day(page, "8 January").click();
    await gone(page);
    await page.getByRole("button", { name: "Book" }).hover();
    await page.getByRole("button", { name: "Book" }).click();
    assert.equal(await page.locator("output").textContent(), "2027-01-05|2027-01-08|2027-01-03");
    assert.equal(await framesDuring(page, 300), 0);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("a tap beside the sheet on a phone closes it, and presses nothing beneath", async () => {
    const page = await browser.newPage({ viewport: { width: 390, height: 800 }, hasTouch: true });
    await openHarness(page, server.url);
    await mount(page, "date-picker", {}, { width: 360 });
    const presses = await page.evaluateHandle(() => {
      const seen: string[] = [];
      document.body.addEventListener("click", (event) => seen.push((event.target as Element).tagName));
      return seen;
    });
    await opener(page, "Stay").tap();
    await page.getByRole("dialog").waitFor();
    const before = await presses.evaluate((seen) => seen.length);
    await page.touchscreen.tap(200, 20);
    await gone(page);
    assert.equal(await presses.evaluate((seen) => seen.length), before);
    await opener(page, "Stay").tap();
    await page.getByRole("dialog").waitFor();
    await page.close();
  });

  it("works by keys alone and returns the focus", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "date-picker");
    await opener(page, "Sailing").focus();
    await page.keyboard.press("Enter");
    await page.getByRole("dialog").waitFor();
    assert.equal(await focused(page), "2027-01-03");
    await page.keyboard.press("PageDown");
    await page.keyboard.press("ArrowRight");
    assert.equal(await focused(page), "2027-02-04");
    await page.keyboard.press("Enter");
    await gone(page);
    assert.equal(await page.getByRole("textbox", { name: "Sailing" }).inputValue(), "4 Feb 2027");
    assert.equal(await opener(page, "Sailing").evaluate((el) => el === document.activeElement), true);
    await page.close();
  });

  // In one step the mouse is off the month by its first move, as in a quick flick.
  for (const steps of [8, 1]) {
    it(`changes month by dragging in ${steps} steps, without choosing the day it started on`, async () => {
      const page = await browser.newPage();
      await openHarness(page, server.url);
      await mount(page, "date-picker");
      await opener(page, "Sailing").hover();
      await opener(page, "Sailing").click();
      await day(page, "14 January").hover();
      const box = await day(page, "14 January").boundingBox();
      assert.ok(box);
      await page.mouse.down();
      await page.mouse.move(box.x - 200, box.y + box.height / 2, { steps });
      await page.mouse.up();
      await page.getByRole("grid", { name: "February 2027" }).waitFor();
      assert.equal(await page.getByRole("textbox", { name: "Sailing" }).inputValue(), "3 Jan 2027");
      await page.close();
    });
  }
});
