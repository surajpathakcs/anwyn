import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const field = (page: Page, name: string) => page.getByRole("textbox", { name });
const opener = (page: Page, name: string) => page.getByRole("button", { name: `Choose time: ${name}` });
const gone = (page: Page) => page.getByRole("dialog").waitFor({ state: "detached" });
const focused = (page: Page) =>
  page.evaluate(() => {
    const at = document.activeElement;
    return at === document.body ? "BODY" : at?.getAttribute("aria-label") || at?.textContent || "";
  });
const has = async (page: Page, id: string, text: string): Promise<void> =>
  eventually(async () => (await page.getByTestId(id).textContent()) === text, `${id} says ${text}`);

describe("time picker in a real browser", () => {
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

  const open = async (options: Parameters<Browser["newPage"]>[0] = {}) => {
    const page = await browser.newPage(options);
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "time-picker");
    return { page, errors };
  };

  it("holds a plain form back, sends what was typed, and is reset", async () => {
    const { page, errors } = await open();
    await page.getByRole("button", { name: "Send" }).click();
    await page.getByText("Please choose a time").waitFor();
    assert.equal(await field(page, "Supper").evaluate((el) => el === document.activeElement), true);
    await field(page, "Supper").fill("7.30pm");
    await page.keyboard.press("Enter");
    await has(page, "plain", "19:30");
    await page.getByRole("button", { name: "Clear" }).click();
    await eventually(async () => (await field(page, "Supper").inputValue()) === "", "cleared");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("is sent, refused and required in our Form", async () => {
    const { page, errors } = await open();
    const book = page.getByRole("button", { name: "Book" });
    await book.click();
    await page.locator(".anwyn-form-note", { hasText: "Please choose a time" }).waitFor();
    assert.equal(await field(page, "Arrival").getAttribute("aria-invalid"), "true");
    await field(page, "Arrival").fill("10");
    await book.click();
    await page.locator(".anwyn-form-note", { hasText: "The rooms aren't ready by then" }).waitFor();
    assert.equal(await field(page, "Arrival").getAttribute("aria-invalid"), "true");
    await field(page, "Arrival").fill("noon");
    await book.click();
    await has(page, "ours", "12:00");
    assert.equal(await field(page, "Closed").isDisabled(), true);
    assert.equal(await opener(page, "Closed").isDisabled(), true);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("opens a list at the value, and never drops the focus", async () => {
    const { page, errors } = await open();
    await opener(page, "Breakfast").click();
    assert.equal(await focused(page), "8:30 AM");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await gone(page);
    assert.equal(await field(page, "Breakfast").inputValue(), "8:35 AM");
    assert.equal(await focused(page), "Choose time: Breakfast");
    for (const leave of ["Escape", "Tab"]) {
      await opener(page, "Breakfast").click();
      await page.keyboard.press(leave);
      await gone(page);
      assert.notEqual(await focused(page), "BODY", leave);
    }
    await opener(page, "Breakfast").click();
    await page.mouse.click(5, 5);
    await gone(page);
    assert.equal(await focused(page), "Choose time: Breakfast");
    await opener(page, "Breakfast").click();
    await page.getByRole("option", { name: "9:00 AM" }).click();
    await gone(page);
    assert.equal(await field(page, "Breakfast").inputValue(), "9:00 AM");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("sends what is being typed when the app sends the form, and refuses what can't be read", async () => {
    const { page, errors } = await open();
    const send = () => page.getByTestId("early").evaluate((form: HTMLFormElement) => form.requestSubmit());
    await field(page, "Early").fill("half past six");
    await send();
    await page.getByText("That doesn't read as a time").waitFor();
    assert.equal(await page.getByTestId("earlier").textContent(), "none");
    await field(page, "Early").fill("7.15");
    await send();
    await has(page, "earlier", "07:15");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  const phone = { viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true };

  it("on a phone, waits for the wheel, changes nothing unturned, and holds the page still", async () => {
    const { page, errors } = await open(phone);
    const done = page.getByRole("button", { name: "Done" });
    const overflow = () => page.evaluate(() => getComputedStyle(document.documentElement).overflow);
    await opener(page, "Tea").tap();
    await done.waitFor();
    assert.equal(await overflow(), "hidden");
    await page.waitForTimeout(500);
    await done.tap();
    await gone(page);
    assert.equal(await field(page, "Tea").inputValue(), "14:32");
    assert.notEqual(await overflow(), "hidden");
    // A tap on a number, and Done while the drum is still on its way there.
    await opener(page, "Tea").tap();
    await done.waitFor();
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      const [hours] = document.querySelectorAll<HTMLElement>(".anwyn-time-wheel");
      hours.querySelectorAll<HTMLElement>('[role="option"]')[20].click();
      requestAnimationFrame(() => document.querySelector<HTMLElement>(".anwyn-time-done")?.click());
    });
    await gone(page);
    assert.equal(await field(page, "Tea").inputValue(), "20:30");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("keeps AM and PM on the sheet at 320 px with text twice the size", async () => {
    const { page, errors } = await open({ ...phone, isMobile: false });
    await page.addStyleTag({ content: "html { font-size: 200% } body { font-size: 1rem }" });
    // At this size the page behind is wider than the phone, so no finger is aimed at it.
    await opener(page, "Breakfast").evaluate((el: HTMLElement) => el.click());
    await page.getByRole("button", { name: "Done" }).waitFor();
    await page.waitForTimeout(600);
    const out = await page.locator(".anwyn-time-sheet").evaluate((sheet) =>
      [...sheet.querySelectorAll("button, [role=listbox]")]
        .map((el) => [el.textContent?.slice(0, 8), el.getBoundingClientRect()] as const)
        .filter(([, box]) => box.left < 0 || box.right > 320)
        .map(([text]) => text),
    );
    assert.deepEqual(out, []);
    assert.ok(await page.locator(".anwyn-time-sheet").evaluate((el) => el.scrollWidth <= el.clientWidth));
    assert.deepEqual(errors(), []);
    await page.close();
  });

  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    it(`turns two wheels on a phone, motion ${reducedMotion}`, async () => {
      const { page, errors } = await open({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true });
      await page.emulateMedia({ reducedMotion });
      await opener(page, "Breakfast").tap();
      const hour = page.getByRole("listbox", { name: "Hour" });
      const minutes = page.getByRole("listbox", { name: "Minutes" });
      await hour.waitFor();
      assert.equal(await focused(page), "Hour");
      const middle = (name: string) =>
        page.getByRole("listbox", { name }).locator('[aria-selected="true"]').textContent();
      assert.equal(await middle("Hour"), "8");
      assert.equal(await middle("Minutes"), "30");
      // What a finger does: the drum is scrolled, and what comes to rest is chosen.
      await hour.evaluate((el) => (el.scrollTop += 88));
      await eventually(async () => (await middle("Hour")) === "10", "ten in the middle");
      await minutes.focus();
      await page.keyboard.press("ArrowDown");
      assert.equal(await middle("Minutes"), "35");
      await page.getByRole("option", { name: "9", exact: true }).tap();
      await eventually(async () => (await middle("Hour")) === "9", "nine in the middle");
      await page.getByRole("button", { name: "pm" }).tap();
      await eventually(async () => (await middle("Hour")) === "1", "the first hour after noon that can be had");
      const done = page.getByRole("button", { name: "Done" });
      assert.ok(((await done.boundingBox())?.height ?? 0) >= 44);
      await done.tap();
      await gone(page);
      assert.match(await field(page, "Breakfast").inputValue(), /^1:\d\d PM$/);
      assert.equal(await focused(page), "Choose time: Breakfast");
      // A press on the backdrop keeps the time as it was.
      const before = await field(page, "Breakfast").inputValue();
      await opener(page, "Breakfast").tap();
      await hour.waitFor();
      await page.touchscreen.tap(160, 20);
      await gone(page);
      assert.equal(await field(page, "Breakfast").inputValue(), before);
      assert.equal(await focused(page), "Choose time: Breakfast");
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 320));
      assert.deepEqual(errors(), []);
      await page.close();
    });
  }
});
