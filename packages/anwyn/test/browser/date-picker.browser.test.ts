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

  it("opens where the date is pressed, and leaves the caret there", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "date-picker");
    const first = page.getByRole("group", { name: "Stay" }).getByRole("textbox").first();
    await first.click();
    await page.getByRole("dialog").waitFor();
    assert.equal(await first.evaluate((el) => el === document.activeElement), true);
    await page.keyboard.press("Escape");
    await gone(page);
    await page.close();
  });

  /** Opens Stay with a finished stay in it, 5 to 8 January, by its button. */
  async function withStay(page: Page) {
    await openHarness(page, server.url);
    await mount(page, "date-picker");
    const fields = page.getByRole("group", { name: "Stay" }).getByRole("textbox");
    const open = async () => {
      await opener(page, "Stay").click();
      await page.getByRole("dialog").waitFor();
      await untilStill(page);
    };
    await open();
    await day(page, "5 January").click();
    await day(page, "8 January").click();
    await gone(page);
    const stay = async () => [await fields.first().inputValue(), await fields.last().inputValue()];
    return { open, stay, last: fields.last() };
  }

  it("a double click keeps the first day, and doesn't start again from the last", async () => {
    const page = await browser.newPage();
    const { open, stay } = await withStay(page);
    await open();
    await day(page, "11 January").dblclick();
    assert.deepEqual(await stay(), ["11 Jan 2027", ""]);
    await day(page, "14 January").dblclick();
    await gone(page);
    assert.deepEqual(await stay(), ["11 Jan 2027", "14 Jan 2027"]);
    await page.close();
  });

  it("starts a new stay after a finished one, from its button or either date", async () => {
    const page = await browser.newPage();
    const { open, stay, last } = await withStay(page);
    await open();
    await day(page, "6 January").click();
    assert.deepEqual(await stay(), ["6 Jan 2027", ""]);
    await page.getByText("Choose the last day").waitFor();
    await day(page, "9 January").click();
    await gone(page);
    await last.click();
    await day(page, "11 January").click();
    assert.deepEqual(await stay(), ["11 Jan 2027", ""]);
    await page.getByRole("button", { name: "Clear" }).click();
    assert.deepEqual(await stay(), ["", ""]);
    await page.getByText("Choose the first day").waitFor();
    await page.close();
  });

  it("takes a third day pressed at once, before the finished stay has closed", async () => {
    const page = await browser.newPage();
    const { open, stay } = await withStay(page);
    await open();
    // Its clock stands still, so a slow machine can't close the calendar between two presses.
    await page.clock.install();
    await page.clock.pauseAt(Date.now() + 60_000);
    for (const date of ["11 January", "14 January", "18 January"]) {
      const box = await day(page, date).boundingBox();
      assert.ok(box);
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    }
    await page.clock.runFor(2000);
    assert.deepEqual(await stay(), ["18 Jan 2027", ""]);
    assert.equal(await page.getByRole("dialog").count(), 1);
    await page.close();
  });

  it("chooses the day that was pressed when the hand is still moving", async () => {
    const page = await browser.newPage();
    const { open, stay } = await withStay(page);
    await open();
    const box = await day(page, "11 January").boundingBox();
    assert.ok(box);
    const press = async (nth: number, by: number) => {
      const [x, y] = [box.x + box.width * (nth + 0.5), box.y + box.height / 2];
      await page.mouse.move(x, y, { steps: 5 });
      await page.mouse.down();
      await page.mouse.move(x + by, y, { steps: 5 });
      await page.mouse.up();
    };
    await press(0, box.width * 1.4);
    assert.deepEqual(await stay(), ["11 Jan 2027", ""]);
    await press(3, box.width);
    await gone(page);
    assert.deepEqual(await stay(), ["11 Jan 2027", "14 Jan 2027"]);
    await page.close();
  });

  it("chooses any length of stay with a wandering mouse, and nothing moves under it", async () => {
    const page = await browser.newPage();
    const { open, stay } = await withStay(page);
    const errors = watchErrors(page);
    const middleOf = async (date: string) => {
      const box = await day(page, date).boundingBox();
      assert.ok(box);
      return [box.x + box.width / 2, box.y + box.height / 2] as const;
    };
    const frame = async () => {
      const boxes = [page.getByRole("dialog"), page.locator(".anwyn-date-view")].map((part) => part.boundingBox());
      return JSON.stringify(await Promise.all(boxes));
    };
    const stays = [
      [1, "22 January", "22 Jan 2027", 0],
      [3, "24 January", "24 Jan 2027", 0],
      [10, "31 January", "31 Jan 2027", 0],
      [20, "10 February", "10 Feb 2027", 1],
      [45, "7 March", "7 Mar 2027", 2],
    ] as const;
    for (const pace of [15, 3]) {
      for (const [nights, date, written, months] of stays) {
        await open();
        const [x, y] = await middleOf("21 January");
        const before = await frame();
        await page.mouse.move(x, y, { steps: pace });
        await page.mouse.down();
        await page.mouse.up();
        assert.deepEqual(await stay(), ["21 Jan 2027", ""], `${nights} nights`);
        // Back over earlier days and out of the grid: pointing only previews.
        await page.mouse.move(...(await middleOf("5 January")), { steps: pace });
        assert.equal(await page.locator(".anwyn-date-band:not([data-anwyn-none])").count(), 0);
        await page.mouse.move(...(await middleOf("30 January")), { steps: pace });
        assert.notEqual(await page.locator(".anwyn-date-band:not([data-anwyn-none])").count(), 0);
        assert.deepEqual(await stay(), ["21 Jan 2027", ""]);
        const next = await page.getByRole("button", { name: "Next month" }).boundingBox();
        assert.ok(next);
        await page.mouse.move(next.x + 10, next.y + 10, { steps: pace });
        for (let i = 0; i < months; i++) {
          await page.mouse.down();
          await page.mouse.up();
        }
        await untilStill(page);
        assert.equal(
          await page.locator('[data-anwyn-side="0"] .anwyn-date-day[aria-disabled]:not([data-anwyn-end])').count(),
          0,
        );
        await page.mouse.move(...(await middleOf(date)), { steps: pace });
        assert.equal(await frame(), before);
        await page.mouse.down();
        await page.mouse.up();
        await gone(page);
        assert.deepEqual(await stay(), ["21 Jan 2027", written], `${nights} nights`);
      }
    }
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("says why a day can't be had, without moving anything", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "date-picker", { minNights: 2, maxNights: 14, taken: "2027-01-20" });
    await opener(page, "Stay").click();
    await page.getByRole("dialog").waitFor();
    await untilStill(page);
    const height = async () => (await page.locator(".anwyn-date-ask").boundingBox())?.height;
    const before = await height();
    const says = async (date: string, words: string) => {
      await day(page, date).click({ force: true }); // Playwright waits for ever on a day that is off
      await page.getByText(words, { exact: true }).waitFor();
      assert.equal(await height(), before, words);
    };
    await says("20 January", "That day is unavailable");
    await says("19 January", "Fewer than 2 nights are free from that day");
    await day(page, "1 January").click();
    await says("1 January", "Choose a day after the first");
    await says("2 January", "That's 1 night. The least is 2");
    await says("16 January", "That's 15 nights. The most is 14");
    await says("23 January", "20 Jan 2027 is unavailable, so end by then");
    await day(page, "15 January").click();
    await gone(page);
    await page.close();
  });

  it("takes a day pressed while the month is still sliding in", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "date-picker");
    await opener(page, "Sailing").click();
    await page.getByRole("dialog").waitFor();
    await untilStill(page);
    const box = await day(page, "20 January").boundingBox();
    assert.ok(box);
    await page.getByRole("button", { name: "Next month" }).click();
    await page.mouse.move(box.x + box.width / 2, box.y + 12);
    await page.mouse.down();
    const meant = await page.evaluate(
      ([x, y]) => document.elementFromPoint(x, y)?.closest("[data-anwyn-day]")?.getAttribute("data-anwyn-day"),
      [box.x + box.width / 2, box.y + 12],
    );
    await page.mouse.up();
    await gone(page);
    const held = await page.getByRole("textbox", { name: "Sailing" }).inputValue();
    assert.ok(meant?.startsWith("2027-02"));
    assert.equal(held, `${Number(meant.slice(-2))} Feb 2027`);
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
