import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, untilAsleep, watchErrors } from "./helpers";
import { startServer } from "./server";

const root = ".anwyn-sideways";
const state = (page: Page): Promise<string | null> => page.locator(root).getAttribute("data-anwyn-state");
const left = async (page: Page, name: string): Promise<number> =>
  (await page.getByRole("button", { name }).boundingBox())?.x ?? Number.NaN;
/** Scrolls the page to so far into the section. */
const into = (page: Page, by: number): Promise<void> =>
  page.locator(root).evaluate((el, y) => window.scrollTo(0, window.scrollY + el.getBoundingClientRect().top + y), by);

describe("sideways in a real browser", () => {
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

  const open = async (options: { reducedMotion?: boolean; dark?: boolean } = {}, width = 900): Promise<Page> => {
    const page = await browser.newPage({ viewport: { width, height: 600 } });
    await openHarness(page, server.url, options);
    await mount(page, "sideways", undefined, { width: width - 40, scrollIntoView: false });
    return page;
  };

  it("carries the stops across as the page goes down, then sleeps", async () => {
    const page = await open();
    const errors = watchErrors(page);
    assert.notEqual(await state(page), "scroll");
    await into(page, 0);
    const start = await left(page, "One");
    await into(page, 400);
    await eventually(async () => Math.abs(start - (await left(page, "One")) - 400) < 2, "moved 400 across");
    await untilAsleep(page);
    await page.evaluate(() => window.__anwyn.unmount());
    await untilAsleep(page);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("arrows go from stop to stop, Tab and links bring a stop in", async () => {
    const page = await open();
    await into(page, 0);
    const start = await left(page, "One");
    await page.getByRole("region", { name: "A year" }).focus();
    await page.keyboard.press("ArrowRight");
    await eventually(async () => Math.abs(start - (await left(page, "One")) - 316) < 2, "one stop on");
    for (let i = 0; i < 6; i++) await page.keyboard.press("Tab");
    await eventually(async () => {
      const x = await left(page, "Six");
      return x > 0 && x < 860;
    }, "the last stop in sight");
    await page.getByRole("link", { name: "To three" }).evaluate((link: HTMLElement) => link.click());
    await eventually(async () => Math.abs((await left(page, "Three")) - start) < 2, "three at the start");
    await page.close();
  });

  for (const [name, options, width] of [
    ["reduced motion", { reducedMotion: true }, 900],
    ["a narrow window", {}, 500],
  ] as const) {
    it(`${name}: an ordinary scroller`, async () => {
      const page = await open(options, width);
      assert.equal(await state(page), "scroll");
      const view = page.locator(".anwyn-sideways-view");
      assert.ok(await view.evaluate((el) => el.scrollWidth > el.clientWidth));
      await page.close();
    });
  }

  it("dark picks the dark colour", async () => {
    const page = await open({ dark: true });
    assert.equal(await page.locator(root).evaluate((el) => getComputedStyle(el).color), "rgb(234, 231, 223)");
    await page.close();
  });
});
