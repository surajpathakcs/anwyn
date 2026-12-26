import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { engine, framesDuring, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const opener = (page: Page, name: string) => page.getByRole("button", { name: `Choose date: ${name}` });
const day = (page: Page, date: string) => page.getByRole("button", { name: new RegExp(`\\b${date} 2027`) });
const gone = (page: Page) => page.getByRole("dialog").waitFor({ state: "detached" });
const focused = (page: Page) => page.evaluate(() => document.activeElement?.getAttribute("data-anwyn-day"));

/** Until its sheet has come up, so a press lands where it was aimed. */
const untilStill = (page: Page) =>
  page.waitForFunction(() => {
    const sheet = document.querySelector(".anwyn-date-pop");
    return sheet && sheet.getAnimations({ subtree: true }).every((move) => move.playState === "finished");
  });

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

  it("a hand that slips while it clicks a day has still chosen it", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "date-picker");
    await opener(page, "Sailing").click();
    const box = await day(page, "14 January").boundingBox();
    assert.ok(box);
    await page.mouse.move(box.x + 6, box.y + 8);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width - 6, box.y + 12, { steps: 4 });
    await page.mouse.up();
    await gone(page);
    assert.equal(await page.getByRole("textbox", { name: "Sailing" }).inputValue(), "14 Jan 2027");
    await page.close();
  });

  it("opens where the date is pressed, leaves the caret there, and moves the last day alone", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "date-picker");
    const stay = page.getByRole("group", { name: "Stay" });
    const [first, last] = [stay.getByRole("textbox").first(), stay.getByRole("textbox").last()];
    await first.click();
    await page.getByRole("dialog").waitFor();
    assert.equal(await first.evaluate((el) => el === document.activeElement), true);
    await day(page, "5 January").click();
    await day(page, "8 January").click();
    await gone(page);
    await last.click();
    await day(page, "11 January").click();
    await gone(page);
    assert.deepEqual([await first.inputValue(), await last.inputValue()], ["5 Jan 2027", "11 Jan 2027"]);
    await last.click();
    await page.getByRole("dialog").waitFor();
    await page.keyboard.press("Escape");
    await gone(page);
    await page.close();
  });

  const chromiumOnly = engine === "chrome" ? false : "only Chromium lets a test move a finger";
  it("changes month under a finger, without choosing the day it started on", { skip: chromiumOnly }, async () => {
    const page = await browser.newPage({ viewport: { width: 390, height: 800 }, hasTouch: true });
    await openHarness(page, server.url);
    await mount(page, "date-picker", {}, { width: 360 });
    await opener(page, "Sailing").tap();
    await untilStill(page);
    const box = await day(page, "14 January").boundingBox();
    assert.ok(box);
    const finger = await page.context().newCDPSession(page);
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await finger.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    for (const by of [20, 60, 110, 160]) {
      await finger.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x - by, y }] });
    }
    await finger.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.getByRole("grid", { name: "February 2027" }).waitFor();
    assert.equal(await page.getByRole("textbox", { name: "Sailing" }).inputValue(), "3 Jan 2027");
    await page.close();
  });
});
