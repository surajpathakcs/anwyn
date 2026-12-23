import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const names = (page: Page): Promise<string[]> =>
  page.locator("tbody tr").evaluateAll((rows) => rows.map((row) => (row as HTMLElement).dataset.key ?? ""));

describe("table in a real browser", () => {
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

  const open = async (width?: number, props = {}): Promise<Page> => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "table", props, width === undefined ? undefined : { width });
    return page;
  };

  it("sorts by a click on a header, and by the keyboard", async () => {
    const page = await open();
    const errors = watchErrors(page);
    const guest = page.getByRole("button", { name: "Guest" });
    await guest.hover();
    await guest.click();
    assert.deepEqual(await names(page), ["Ailsa", "Bram", "Cara", "Dina"]);
    await page.keyboard.press("Enter");
    assert.deepEqual(await names(page), ["Dina", "Cara", "Bram", "Ailsa"]);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("chooses a run of rows with Shift", async () => {
    const page = await open();
    const box = (name: string) => page.getByRole("checkbox", { name: `Select ${name}` });
    await box("Ailsa").hover();
    await box("Ailsa").click();
    await box("Dina").click({ modifiers: ["Shift"] });
    assert.equal(await page.locator("tr[data-picked]").count(), 3);
    await page.close();
  });

  it("becomes a list in a narrow place, without widening it", async () => {
    const page = await open(300);
    const row = page.locator("tbody tr").first();
    assert.equal(await row.evaluate((el) => getComputedStyle(el).display), "grid");
    assert.ok(await page.locator(".anwyn-table-scroll").evaluate((el) => el.scrollWidth <= el.clientWidth));
    await page.getByRole("combobox", { name: "Sort by" }).selectOption("guest");
    assert.deepEqual(await names(page), ["Ailsa", "Bram", "Cara", "Dina"]);
    assert.ok(!(await page.locator("thead").isVisible()));
    await page.close();
  });

  it("leaves room beside a very long first column", async () => {
    const page = await open(560, { long: true });
    const hidden = await page.locator(".anwyn-table-scroll").evaluate((el) => el.scrollWidth - el.clientWidth);
    assert.equal(hidden, 0);
    await page.close();
  });
});
