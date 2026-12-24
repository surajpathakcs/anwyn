import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { fling, launch, mount, openHarness, untilThrown, watchErrors } from "./helpers";
import { startServer } from "./server";

const thumb = (page: Page, n: number) => page.getByRole("button", { name: `Room ${n}` });
const current = (page: Page) => page.locator("[data-anwyn-current] .anwyn-lightbox-picture");
const counts = (page: Page, text: string) => page.locator(".anwyn-lightbox-count", { hasText: text }).waitFor();
const gone = (page: Page) => page.locator("dialog").waitFor({ state: "detached" });

/** Waits for the photo to stop moving, and says where it is. */
async function rest(page: Page) {
  await current(page).evaluate(async (el) => {
    await Promise.allSettled(
      el
        .closest("dialog")
        ?.getAnimations({ subtree: true })
        .map((animation) => animation.finished) ?? [],
    );
  });
  const box = await current(page).boundingBox();
  assert.ok(box);
  return box;
}

async function open(browser: Browser, url: string, n: number): Promise<Page> {
  const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
  await openHarness(page, url);
  await mount(page, "lightbox");
  await thumb(page, n).hover();
  await thumb(page, n).click();
  await counts(page, `${n} of 4`);
  return page;
}

describe("lightbox in a real browser", () => {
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

  it("grows into the window, goes by the keys and gives the focus back", async () => {
    const page = await open(browser, server.url, 2);
    const errors = watchErrors(page);
    const box = await rest(page);
    assert.ok(Math.abs(box.x + box.width / 2 - 450) < 1);
    assert.ok(Math.abs(box.height - (700 - 9 * 15)) < 2);
    await page.keyboard.press("ArrowRight");
    await counts(page, "3 of 4");
    await rest(page);
    await page.keyboard.press("Escape");
    await gone(page);
    assert.ok(await thumb(page, 3).evaluate((el) => el === document.activeElement));
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("is swiped to the next photo", async () => {
    const page = await untilThrown(async () => {
      const page = await open(browser, server.url, 1);
      const box = await rest(page);
      const from = { x: box.x + box.width / 2 + 100, y: box.y + box.height / 2 };
      await page.mouse.move(from.x, from.y);
      return { page, thrown: await fling(page, from, -200) };
    });
    await counts(page, "2 of 4");
    assert.ok(Math.abs((await rest(page)).x + (await rest(page)).width / 2 - 450) < 1);
    await page.close();
  });

  it("zooms at a double click, pans, and closes when pulled down", async () => {
    const page = await open(browser, server.url, 1);
    const box = await rest(page);
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.dblclick(x, y);
    assert.ok((await rest(page)).width > box.width * 2);
    // From the top of the window to the bottom, further than it can go. Outside it, engines report the mouse differently.
    await page.mouse.move(x, 10);
    await page.mouse.down();
    await page.mouse.move(x, 690, { steps: 4 });
    await page.mouse.up();
    // Held to its edge: the top of the photo can't come below the top of the window.
    assert.ok(Math.abs((await rest(page)).y) < 1.5);
    await page.keyboard.press("0");
    await rest(page);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + 320, { steps: 8 });
    await page.mouse.up();
    await gone(page);
    await page.close();
  });
});
