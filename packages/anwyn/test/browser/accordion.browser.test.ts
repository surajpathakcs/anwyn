import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const foldHeight = (page: Page, nth: number): Promise<number> =>
  page
    .locator(".anwyn-accordion-fold")
    .nth(nth)
    .evaluate((el: HTMLElement) => el.offsetHeight);

describe("accordion in a real browser", () => {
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

  async function open(): Promise<{ page: Page; errors: () => string[] }> {
    const page = await browser.newPage({ viewport: { width: 700, height: 600 } });
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "accordion", {}, { scrollIntoView: false });
    return { page, errors };
  }

  it("keeps the pressed title in place while the one above closes", async () => {
    const { page, errors } = await open();
    const first = page.getByRole("button", { name: "Dogs" });
    const second = page.getByRole("button", { name: "Late arrival" });
    await first.hover();
    await first.click();
    await page.waitForTimeout(600);
    await page.evaluate(() => window.scrollTo(0, 250));
    await second.hover();
    const before = (await second.boundingBox())?.y ?? 0;
    await second.click();
    // However long that takes on a slow machine.
    await eventually(async () => (await foldHeight(page, 0)) === 0, "the first row closes");
    await page.waitForTimeout(200);
    assert.ok(Math.abs(((await second.boundingBox())?.y ?? 0) - before) < 2);
    assert.ok((await foldHeight(page, 1)) > 200);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("opens and closes from the keyboard", async () => {
    const { page } = await open();
    await page.getByRole("button", { name: "Dogs" }).focus();
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await eventually(async () => (await foldHeight(page, 2)) > 200, "the last row opens");
    await page.keyboard.press("Space");
    await eventually(async () => (await foldHeight(page, 2)) === 0, "the last row closes");
    assert.equal(await page.locator('[hidden="until-found"]').count(), 3);
    await page.close();
  });

  it("opens the row the browser finds words in", async () => {
    const { page } = await open();
    // Find on page itself can't be driven from a test, so this sends the event it sends.
    // Again if need be: on a busy machine the first can come before the piece is listening.
    await eventually(
      () =>
        page.evaluate(() => {
          document.querySelectorAll('[role="region"]')[2].dispatchEvent(new Event("beforematch", { bubbles: true }));
          return document.querySelectorAll('[aria-expanded="true"]').length === 1;
        }),
      "the row opening",
    );
    await eventually(async () => (await foldHeight(page, 2)) > 200, "the row at its full height");
    await page.close();
  });
});
