import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, untilAsleep, watchErrors } from "./helpers";
import { startServer } from "./server";

const VIEW = ".anwyn-scroll-viewport";
const at = (page: Page): Promise<{ top: number; left: number; bottom: number }> =>
  page.evaluate((view) => {
    const el = document.querySelector(view);
    if (!el) return { top: -1, left: -1, bottom: -1 };
    const { scrollTop, scrollLeft, scrollHeight, clientHeight } = el;
    return { top: scrollTop, left: scrollLeft, bottom: scrollHeight - clientHeight - scrollTop };
  }, VIEW);
const more = (page: Page): Promise<string | null> => page.locator(VIEW).first().getAttribute("data-anwyn-more");
const boxOf = async (page: Page, selector: string) => {
  const box = await page.locator(selector).first().boundingBox();
  assert.ok(box);
  return box;
};
/** How far down its rail the bar is, 0 to 1. */
const along = async (page: Page): Promise<number> => {
  const rail = await boxOf(page, '[data-anwyn-rail="y"]');
  const bar = await boxOf(page, '[data-anwyn-rail="y"] > .anwyn-scroll-bar');
  return (bar.y - rail.y) / (rail.height - bar.height);
};
const near = (a: number, b: number, by: number): boolean => Math.abs(a - b) <= by;

describe("scroll area in a real browser", () => {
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

  const open = async (props = {}): Promise<{ page: Page; errors: () => string[] }> => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "scroll-area", props);
    return { page, errors };
  };

  it("the bar follows the wheel, and the edges say where there is more", async () => {
    const { page, errors } = await open();
    assert.equal(await more(page), "bottom");
    const box = await boxOf(page, VIEW);
    await page.mouse.move(box.x + 50, box.y + 50);
    await page.mouse.wheel(0, 300);
    await eventually(async () => near((await at(page)).top, 300, 2), "it scrolls");
    await eventually(async () => near(await along(page), 0.5, 0.02), "the bar is halfway");
    await eventually(async () => (await more(page)) === "top bottom", "both edges fade");
    // Over the bar itself the wheel still works, and hands over to the page at the end.
    const before = await page.evaluate(() => scrollY);
    await page.mouse.move(box.x + box.width - 5, box.y + 20);
    await page.mouse.wheel(0, 500);
    await eventually(async () => (await more(page)) === "top", "it is at the end");
    assert.equal(await page.evaluate(() => scrollY), before);
    await page.mouse.wheel(0, 200);
    await eventually(async () => (await page.evaluate(() => scrollY)) > before, "the page goes on");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("the bar can be dragged, and its rail pressed", async () => {
    const { page } = await open();
    const rail = await boxOf(page, '[data-anwyn-rail="y"]');
    const x = rail.x + rail.width / 2;
    await page.mouse.move(x, rail.y + 10);
    await page.mouse.down();
    await page.mouse.move(x - 60, rail.y + 80, { steps: 5 });
    const { top } = await at(page);
    assert.ok(top > 200 && top < 500, `${String(top)} px down`);
    // More arrives in the middle of it: the bar stays under the mouse.
    await page.evaluate(() => {
      document.querySelector("button")?.click();
    });
    await page.mouse.move(x, rail.y + rail.height + 50, { steps: 5 });
    assert.ok((await at(page)).bottom < 2);
    await page.mouse.up();
    await page.mouse.move(x, rail.y, { steps: 3 });
    assert.ok((await at(page)).bottom < 2, "it has let go");

    await page.mouse.move(x, rail.y + 40);
    await page.mouse.down();
    await page.mouse.up();
    await eventually(async () => {
      const bar = await boxOf(page, '[data-anwyn-rail="y"] > .anwyn-scroll-bar');
      return near(bar.y + bar.height / 2, rail.y + 40, 2);
    }, "the bar comes to where the rail was pressed");
    assert.equal(await page.evaluate(() => String(getSelection())), "");
    await page.close();
  });

  it("is stopped at by Tab only while there is something to scroll", async () => {
    const { page } = await open();
    await page.getByRole("button", { name: "Taller" }).focus();
    await page.keyboard.press("Tab");
    const log = page.getByRole("region", { name: "Log" });
    assert.ok(await log.evaluate((el) => el === document.activeElement));
    await page.keyboard.press("End");
    await eventually(async () => (await at(page)).bottom < 2, "End goes to the end");
    assert.equal(await page.getByRole("region", { name: "Other" }).count(), 0);
    await page.keyboard.press("Tab");
    assert.ok(!(await page.evaluate((view) => document.activeElement?.matches(view), VIEW)));

    await page.getByRole("button", { name: "Few" }).click();
    await eventually(async () => (await page.getByRole("region").count()) === 0, "it's no region any more");
    assert.equal(await more(page), "");
    assert.equal(await page.locator('[data-anwyn-rail="y"]').first().isVisible(), false);
    await page.close();
  });

  it("stays at the end as more arrives, until you scroll back", async () => {
    const { page } = await open({ stickToEnd: true, keep: 45 });
    const add = page.getByRole("button", { name: "More" });
    assert.ok((await at(page)).bottom < 2);
    // Faster than the scrolling is heard of, and past where the first lines go.
    for (let i = 0; i < 6; i++) await add.click({ noWaitAfter: true });
    await eventually(async () => (await at(page)).bottom < 2, "it's still at the end");
    await page.getByRole("button", { name: "Taller" }).click();
    await eventually(async () => (await at(page)).bottom < 2, "a new size keeps it there");
    assert.equal(await page.locator(".anwyn-scroll").first().getAttribute("data-anwyn-moving"), null);

    const box = await boxOf(page, VIEW);
    await page.mouse.move(box.x + 50, box.y + 50);
    await page.mouse.wheel(0, -200);
    await eventually(async () => (await at(page)).bottom > 150, "it goes back");
    // What is being read stays where it is.
    const first = (): Promise<string> =>
      page.evaluate(({ x, y }) => document.elementFromPoint(x + 20, y + 60)?.textContent ?? "", box);
    const read = await first();
    await add.click();
    await page.waitForTimeout(100);
    assert.ok((await at(page)).bottom > 150);
    if (await page.evaluate(() => CSS.supports("overflow-anchor: auto"))) assert.equal(await first(), read);

    await page.mouse.move(box.x + 50, box.y + 50);
    await page.mouse.wheel(0, 2000);
    await eventually(async () => (await at(page)).bottom < 2, "back at the end");
    await add.click();
    await eventually(async () => (await at(page)).bottom < 2, "it follows again");
    await page.close();
  });

  it("goes both ways, and from right to left", async () => {
    const { page } = await open({ axis: "both", dir: "rtl" });
    assert.equal(await more(page), "bottom left");
    const rail = await boxOf(page, '[data-anwyn-rail="x"]');
    const bar = await boxOf(page, '[data-anwyn-rail="x"] > .anwyn-scroll-bar');
    assert.ok(near(bar.x + bar.width, rail.x + rail.width, 1), "the bar starts at the right");
    await page.mouse.move(bar.x + 20, bar.y + 7);
    await page.mouse.down();
    await page.mouse.move(rail.x - 60, bar.y + 7, { steps: 5 });
    await page.mouse.up();
    await eventually(async () => (await more(page)) === "bottom right", "it's at the left end");
    assert.ok((await at(page)).left < -300);
    const now = await boxOf(page, '[data-anwyn-rail="x"] > .anwyn-scroll-bar');
    assert.ok(near(now.x, rail.x, 1.5), "and so is the bar");
    await page.close();
  });

  it("does no work once it's still, and leaves nothing behind", async () => {
    const { page, errors } = await open();
    const box = await boxOf(page, VIEW);
    await page.mouse.move(box.x + 50, box.y + 50);
    await page.mouse.wheel(0, 100);
    await untilAsleep(page);
    await eventually(
      async () => (await page.locator(".anwyn-scroll").first().getAttribute("data-anwyn-moving")) === null,
      "it's no longer moving",
    );
    await page.evaluate(() => window.__anwyn.unmount());
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("shows everything on paper, and the browser's bar in forced colours", async () => {
    const { page } = await open();
    const style = (name: string): Promise<string> =>
      page
        .locator(VIEW)
        .first()
        .evaluate((el, prop) => getComputedStyle(el).getPropertyValue(prop), name);
    assert.equal(await style("scrollbar-width"), "none");
    await page.emulateMedia({ forcedColors: "active" });
    // Firefox here can't be made to pretend.
    if (await page.evaluate(() => matchMedia("(forced-colors: active)").matches)) {
      assert.equal(await style("scrollbar-width"), "auto");
      assert.equal(await page.locator('[data-anwyn-rail="y"]').first().isVisible(), false);
    }
    await page.emulateMedia({ forcedColors: "none", media: "print" });
    // The size it's given in a style wins over a sheet, so ours has to insist.
    assert.ok((await boxOf(page, ".anwyn-scroll")).height >= 800);
    await page.close();
  });
});
