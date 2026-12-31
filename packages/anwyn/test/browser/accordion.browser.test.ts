import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, pause, startAtTop, watchErrors } from "./helpers";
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
    await startAtTop(page);
    return { page, errors };
  }

  /** Opens the first row, then the second from where the page is, and answers how far the page scrolled on the way. */
  const swap = async (page: Page, from: number): Promise<number[]> => {
    await page.getByRole("button", { name: "Dogs" }).click();
    await eventually(async () => (await foldHeight(page, 0)) > 200, "the first row opens");
    await pause(page, 500);
    await page.evaluate((top) => window.scrollTo(0, top), from);
    await page.evaluate(() => {
      const seen: number[] = [];
      Object.assign(window, { seen });
      const look = (): void => {
        seen.push(scrollY);
        requestAnimationFrame(look);
      };
      look();
    });
    await page.getByRole("button", { name: "Late arrival" }).click();
    // However long that takes on a slow machine.
    await eventually(async () => (await foldHeight(page, 0)) === 0, "the first row closes");
    await pause(page, 500);
    assert.ok((await foldHeight(page, 1)) > 200);
    return page.evaluate(() => (window as unknown as { seen: number[] }).seen);
  };

  it("leaves the page still as one row closes above another that opens", async () => {
    const { page, errors } = await open();
    for (const from of [100, 170]) {
      const seen = await swap(page, from);
      assert.deepEqual([...new Set(seen)], [from]);
      await page.getByRole("button", { name: "Late arrival" }).click();
      await eventually(async () => (await foldHeight(page, 1)) === 0, "the second row closes");
    }
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("follows the pressed title when it would leave at the top", async () => {
    const { page, errors } = await open();
    await swap(page, 420);
    const top = (await page.getByRole("button", { name: "Late arrival" }).boundingBox())?.y ?? 0;
    assert.ok(top > 90 && top < 102, `${top}`);
    assert.equal(await page.evaluate(() => document.documentElement.style.overflowAnchor), "");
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
