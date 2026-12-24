import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("phone field in a real browser", () => {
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

  const open = async (props = {}, width?: number) => {
    const page: Page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "phone-field", props, width ? { width } : undefined);
    const number = page.getByRole("textbox", { name: "Your phone number" });
    const country = page.getByRole("button", { name: /^Country/ });
    /** What's in the field, with the caret as a bar. */
    const state = (): Promise<string> =>
      number.evaluate((el: HTMLInputElement) => {
        const at = el.selectionStart ?? 0;
        return `${el.value.slice(0, at)}|${el.value.slice(at)}`;
      });
    return { page, errors, number, country, state, keys: page.keyboard };
  };

  it("spaces it as it's typed, and the caret stays by its digit", async () => {
    const { page, errors, number, country, state, keys } = await open();
    await number.hover();
    await number.click();
    await keys.type("07400 123456");
    assert.equal(await state(), "07400 123456|");
    for (let i = 0; i < 6; i++) await keys.press("ArrowLeft");
    await keys.press("Backspace");
    assert.equal(await state(), "0740|1 23456", "past the space, to the 0");
    await keys.type("5");
    assert.equal(await state(), "07405| 123456");
    await keys.press("Tab");
    assert.equal(await number.inputValue(), "7405 123456");
    await number.click();
    await keys.press("ControlOrMeta+a");
    await keys.type("+4740612345");
    assert.equal(await state(), "40 61 23 45|");
    assert.equal(await country.getAttribute("aria-label"), "Country: Norway +47");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("with twice the type on a small screen, all of the number shows", async () => {
    for (const width of [232, 180, 151]) {
      const { page, errors, number, keys } = await open({}, width);
      await page.addStyleTag({
        content: "html { font-size: 200%; font-family: Arial, 'Liberation Sans' } #stage { font-family: inherit }",
      });
      await number.click();
      await keys.type("07400123456");
      await keys.press("Tab");
      const [room, wanted] = await number.evaluate((el) => [el.clientWidth, el.scrollWidth]);
      assert.ok(wanted <= room, `${wanted} in ${room}`);
      const field = page.locator(".anwyn-phone-field");
      const spill = await field.evaluate((el) => el.scrollWidth - el.clientWidth);
      assert.ok(spill <= 0, `nothing spills at ${width}`);
      assert.deepEqual(errors(), []);
      await page.close();
    }
  });

  it("the list opens beside it, finds a country by mouse and keyboard, and lets go", async () => {
    const { page, errors, number, country, keys } = await open({}, 320);
    const search = page.getByRole("combobox", { name: "Name or code" });
    const list = page.locator(".anwyn-phone-panel");
    await country.hover();
    await country.click();
    await eventually(() => search.evaluate((el) => el === document.activeElement), "the search has the focus");
    const [box, view] = [await list.boundingBox(), page.viewportSize()];
    assert.ok(box && view && box.x >= 0 && box.x + box.width <= view.width && box.y + box.height <= view.height);
    await keys.type("icel");
    await keys.press("Enter");
    await eventually(async () => (await list.count()) === 0, "it's gone");
    assert.equal(await country.getAttribute("aria-label"), "Country: Iceland +354");
    assert.equal(await number.evaluate((el) => el === document.activeElement), true);
    await country.click();
    const norway = page.getByRole("option", { name: "Norway" });
    await norway.hover();
    await norway.click();
    assert.equal(await country.getAttribute("aria-label"), "Country: Norway +47");
    await country.click();
    await keys.press("Escape");
    await eventually(async () => (await list.count()) === 0, "it's gone again");
    assert.equal(await country.evaluate((el) => el === document.activeElement), true);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("in a Form: a short number gets the focus, and the whole one is sent", async () => {
    const { page, errors, number, keys } = await open();
    await number.click();
    await keys.type("07400 123");
    await keys.press("Enter");
    await eventually(async () => (await number.getAttribute("aria-invalid")) === "true", "it's judged");
    assert.equal(await number.evaluate((el) => el === document.activeElement), true);
    await keys.press("End");
    await keys.type("456");
    await eventually(async () => (await number.getAttribute("aria-invalid")) !== "true", "right again");
    await keys.press("Enter");
    await eventually(async () => (await page.locator("output").textContent()) !== "", "sent");
    assert.equal(await page.locator("output").textContent(), '[["phone","+447400123456"]]');
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
