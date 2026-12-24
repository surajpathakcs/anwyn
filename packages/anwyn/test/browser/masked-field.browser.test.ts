import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Locator, Page } from "playwright-core";
import { engine, eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

/** What's in the field, with the caret or the ends of the selection as bars. */
const state = (field: Locator): Promise<string> =>
  field.evaluate((el: HTMLInputElement) => {
    const [from, to] = [el.selectionStart ?? 0, el.selectionEnd ?? 0];
    const selected = to > from ? `${el.value.slice(from, to)}|` : "";
    return `${el.value.slice(0, from)}|${selected}${el.value.slice(to)}`;
  });

describe("masked field in a real browser", () => {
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
    await mount(page, "masked-field", props, width ? { width } : undefined);
    const sort = page.getByRole("textbox", { name: "Sort code" });
    await sort.hover();
    await sort.click();
    return { page, errors, sort, keys: page.keyboard };
  };

  it("keeps the caret among the digits, whatever is done to them", async () => {
    const { page, errors, sort, keys } = await open();
    await keys.type("12345");
    assert.equal(await state(sort), "12-34-5|");
    for (let i = 0; i < 3; i++) await keys.press("ArrowLeft");
    await keys.press("Backspace");
    assert.equal(await state(sort), "12|-45", "past the dash, to the 3");
    await keys.type("9");
    assert.equal(await state(sort), "12-9|4-5");
    await keys.press("Home");
    await keys.press("Shift+ArrowRight");
    await keys.press("Shift+ArrowRight");
    await keys.press("ControlOrMeta+x");
    assert.equal(await state(sort), "|94-5");
    await keys.press("End");
    await keys.press("ControlOrMeta+v");
    assert.equal(await state(sort), "94-51-2|");
    await keys.press("ControlOrMeta+z");
    await keys.press("ControlOrMeta+z");
    assert.equal(await sort.inputValue(), "12-94-5");
    await keys.press("ControlOrMeta+a");
    await keys.type("7x");
    assert.equal(await state(sort), "7|");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("Ctrl and Delete goes on past a dash", { skip: process.platform === "darwin" }, async () => {
    const { page, sort, keys } = await open();
    await keys.type("123456");
    await keys.press("Home");
    for (let i = 0; i < 4; i++) await keys.press("Control+Delete");
    assert.equal(await sort.inputValue(), "");
    await page.close();
  });

  it("the guide can be read, and goes along when the text is longer than the field", async () => {
    const { page, sort, keys } = await open({}, 70);
    await keys.type("12345");
    const apart = (): Promise<number> =>
      page.evaluate(() => {
        const input = document.querySelector<HTMLInputElement>(".anwyn-masked input");
        const guide = document.querySelector(".anwyn-masked-guide");
        return Math.abs((input?.scrollLeft ?? 0) - (guide?.scrollLeft ?? 0));
      });
    assert.ok((await sort.evaluate((el) => el.scrollLeft)) > 0, "it's longer than the field");
    await eventually(async () => (await apart()) < 1, "together at the end");
    await keys.press("Home");
    await eventually(async () => (await apart()) < 1, "and at the start");
    const contrast = (): Promise<number> =>
      page.evaluate(() => {
        const guide = document.querySelector<HTMLElement>(".anwyn-masked-guide");
        const box = document.querySelector<HTMLElement>(".anwyn-masked-field");
        if (!guide || !box) return 0;
        const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
        const light = (...layers: string[]): number => {
          if (!canvas) return 0;
          for (const layer of ["#fff", ...layers]) {
            canvas.fillStyle = layer;
            canvas.fillRect(0, 0, 1, 1);
          }
          const [r, g, b] = [...canvas.getImageData(0, 0, 1, 1).data].map((part) => {
            const c = part / 255;
            return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const bed = getComputedStyle(box).backgroundColor;
        if (getComputedStyle(guide).opacity !== "1") return 0;
        return (light(bed) + 0.05) / (light(bed, getComputedStyle(guide).color) + 0.05);
      });
    await eventually(async () => (await contrast()) >= 4.5, "dark enough to read");
    await page.close();
  });

  it("a phone that puts in whole words gets its letters once", { skip: engine !== "chrome" }, async () => {
    const { page, errors, keys } = await open();
    const reference = page.getByRole("textbox", { name: "Booking reference" });
    await reference.click();
    const phone = await page.context().newCDPSession(page);
    for (const text of ["a", "ab", "ab1", "ab12"]) {
      await phone.send("Input.imeSetComposition", { text, selectionStart: text.length, selectionEnd: text.length });
    }
    assert.equal(await page.locator('select[name="reference"]').inputValue(), "AB-12");
    await phone.send("Input.insertText", { text: "ab1234" });
    await eventually(async () => (await state(reference)) === "AB-1234|", "written once it's finished");
    await keys.press("Tab");
    assert.equal(await reference.inputValue(), "AB-1234");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("in a Form: an unfinished one gets the focus, and what's sent is what was typed", async () => {
    const { page, errors, sort, keys } = await open();
    await keys.type("1234");
    const send = page.getByRole("button", { name: "Send" });
    await send.hover();
    await send.click();
    await eventually(() => sort.evaluate((el) => el === document.activeElement), "the focus is there");
    assert.equal(await sort.getAttribute("aria-invalid"), "true");
    await keys.press("End");
    await keys.type("56");
    await keys.press("Enter");
    await eventually(async () => (await page.locator("output").textContent()) !== "", "sent");
    assert.equal(await page.locator("output").textContent(), '[["sort","123456"],["reference",""]]');
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("the guide lies exactly behind what's typed, on a page from right to left too", async () => {
    for (const dir of [undefined, "rtl"]) {
      const { page, errors, sort, keys } = await open({ dir }, 320);
      await keys.type("123");
      const [end, next] = await page.evaluate(() => {
        const guide = document.querySelector(".anwyn-masked-guide");
        const typed = guide?.querySelector("span")?.getBoundingClientRect();
        const range = document.createRange();
        if (guide?.lastChild) range.selectNodeContents(guide.lastChild);
        return [typed?.right ?? 0, range.getBoundingClientRect().left];
      });
      assert.ok(Math.abs(end - next) < 1, `${end} and ${next}`);
      assert.equal(await sort.inputValue(), "12-3");
      assert.equal(await sort.evaluate((el) => getComputedStyle(el).textAlign), dir ? "right" : "left");
      const spills = await page
        .locator(".anwyn-masked, .anwyn-masked-field")
        .evaluateAll((all) => all.filter((el) => el.scrollWidth > el.clientWidth).length);
      assert.equal(spills, 0);
      assert.deepEqual(errors(), []);
      await page.close();
    }
  });
});
