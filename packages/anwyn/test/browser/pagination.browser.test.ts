import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, untilAsleep, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("pagination in a real browser", () => {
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

  const open = async (props: Record<string, unknown> = {}, width = 480) => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "pagination", props, { width });
    await page.locator("[data-anwyn-placed]").waitFor();
    return { page, errors };
  };
  const current = (page: Page) => page.locator('[aria-current="page"]').textContent();
  /** The mark lies right under the current page. */
  const marked = (page: Page) =>
    page.evaluate(() => {
      const mark = document.querySelector(".anwyn-pages-mark")?.getBoundingClientRect();
      const cell = document.querySelector('[aria-current="page"]')?.getBoundingClientRect();
      return !!mark && !!cell && Math.abs(mark.left - cell.left) < 1 && Math.abs(mark.width - cell.width) < 1;
    });

  for (const rtl of [false, true])
    it(`keeps Next under the mouse from the first page to the last${rtl ? ", right to left" : ""}`, async () => {
      const { page, errors } = await open({ pages: 12, rtl });
      const next = page.getByRole("button", { name: "Next page" });
      await next.hover();
      const was = await next.boundingBox();
      for (let i = 2; i <= 12; i++) {
        await page.mouse.down();
        await page.mouse.up();
        assert.equal(await current(page), String(i));
        assert.deepEqual(await next.boundingBox(), was);
      }
      await eventually(() => marked(page), "the mark arrived");
      await untilAsleep(page);
      assert.deepEqual(errors(), []);
      await page.close();
    });

  it("goes to a page typed in the gap, and follows its link", async () => {
    const { page, errors } = await open({ links: true });
    const gap = page.getByRole("textbox", { name: "Go to a page, 6 to 39" });
    await gap.hover();
    await gap.click();
    await page.keyboard.type("23");
    await page.keyboard.press("Enter");
    await eventually(async () => page.url().endsWith("#page-23"), "followed");
    assert.equal(await current(page), "23");
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), "23");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await eventually(async () => page.url().endsWith("#page-24"), "the next one by key");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("is short in little room, and long again with more, in a row of things too", async () => {
    const { page } = await open({ row: true }, 300);
    const short = page.locator(".anwyn-pages-now");
    await short.waitFor();
    await short.click();
    await page.keyboard.type("9");
    await page.keyboard.press("Enter");
    await page.evaluate(() => {
      const stage = document.getElementById("stage");
      if (stage) stage.style.width = "600px";
    });
    await short.waitFor({ state: "hidden" });
    assert.equal(await current(page), "9");
    await page.close();
  });

  it("puts the mark back when a page fails", async () => {
    const { page, errors } = await open({ slow: 400 });
    const gap = page.getByRole("textbox", { name: "Go to a page, 6 to 39" });
    await gap.click();
    await page.keyboard.type("13");
    await page.keyboard.press("Enter");
    await page.locator('nav[aria-busy="true"]').waitFor();
    await eventually(async () => (await current(page)) === "1", "back on the first");
    await eventually(() => marked(page), "and the mark with it");
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
