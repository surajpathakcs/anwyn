import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const seen = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll(".anwyn-loader-mark")].map((el) => getComputedStyle(el).visibility),
  );
const moving = (page: Page) =>
  page.evaluate(() => document.getAnimations().map((a) => (a as CSSAnimation).animationName));

describe("loader in a real browser", () => {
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

  it("is unseen at first, keeps its room, and then says it's still going", async () => {
    const page = await browser.newPage({ viewport: { width: 320, height: 640 } });
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "loader", { after: 700 }, { width: 320 });
    assert.ok((await seen(page)).every((v) => v === "hidden"));
    const tall = () => page.locator("#stage").evaluate((el) => el.getBoundingClientRect().height);
    const height = await tall();
    await eventually(async () => (await seen(page)).every((v) => v === "visible"), "they come");
    await eventually(async () => (await page.getByText("Still airing").count()) === 1, "the later word");
    assert.equal(await tall(), height);
    assert.ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= 320);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("only fades under reduced motion", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url, { reducedMotion: true });
    await mount(page, "loader", { after: 0 });
    await page.waitForTimeout(500);
    assert.deepEqual([...new Set(await moving(page))].sort(), ["anwyn-loader-fade", "anwyn-loader-in"]);
    await page.close();
  });
});
