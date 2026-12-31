import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

/** Where each strip of the first figure stands, in digits from nought. */
const places = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll(".anwyn-stat:first-child .anwyn-stat-digit > span")].map((strip) => {
      const moved = strip.getBoundingClientRect().top - (strip.parentElement?.getBoundingClientRect().top ?? 0);
      return (-moved / strip.getBoundingClientRect().height) * 10;
    }),
  );

/** Notes in every frame whether a strip stands between two digits: one look from here can come too soon or too late. */
const watchRolling = (page: Page) =>
  page.evaluate(() => {
    const look = (): void => {
      for (const strip of document.querySelectorAll(".anwyn-stat:first-child .anwyn-stat-digit > span")) {
        const { top, height } = strip.getBoundingClientRect();
        const at = ((top - (strip.parentElement?.getBoundingClientRect().top ?? 0)) / height) * 10;
        if (Math.abs(at - Math.round(at)) > 0.05) document.body.dataset.rolled = "";
      }
      requestAnimationFrame(look);
    };
    look();
  });

describe("stat in a real browser", () => {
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

  it("rolls to the next figure without moving what is under it", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "stat", {}, { width: 700 });
    const below = () =>
      page
        .locator(".anwyn-stat-story")
        .first()
        .evaluate((el) => el.getBoundingClientRect().top);
    const top = await below();
    assert.deepEqual(
      (await places(page)).map((at) => Math.round(at) || 0),
      [8, 9, 6, 0],
    );
    await watchRolling(page);
    assert.equal(await page.locator("body[data-rolled]").count(), 0, "still before it changes");
    await page.locator("button").click();
    await eventually(
      async () => (await places(page)).map((at) => Math.round(at) || 0).join("") === "12480",
      "it arrives",
    );
    assert.equal(await page.locator("body[data-rolled]").count(), 1, "it rolled on the way");
    assert.equal(await below(), top);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("is there at once under reduced motion, and fits 320 px, right to left", async () => {
    const page = await browser.newPage({ viewport: { width: 320, height: 640 } });
    await openHarness(page, server.url, { reducedMotion: true });
    await page.evaluate(() => (document.documentElement.dir = "rtl"));
    await mount(page, "stat", {}, { width: 320 });
    await page.locator("button").click();
    assert.deepEqual(
      (await places(page)).map((at) => Math.round(at) || 0),
      [1, 2, 4, 8, 0],
    );
    const wide = await page.evaluate(() =>
      Math.max(...[...document.querySelectorAll("#stage *:not(path)")].map((el) => el.getBoundingClientRect().right)),
    );
    assert.ok(wide <= 320.5, String(wide));
    await page.close();
  });
});
