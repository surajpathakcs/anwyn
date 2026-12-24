import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import {
  eventually,
  fling,
  framesDuring,
  launch,
  mount,
  openHarness,
  screenshotBytes,
  untilAsleep,
  untilThrown,
  watchErrors,
} from "./helpers";
import { startServer } from "./server";

const ROOT = "#stage .anwyn-develop";
const PHOTO = "#stage .anwyn-develop-photo";

/** Five photos that develop in half a second, so tests about moving don't wait for the real thing. */
const quick = {
  duration: 500,
  photos: [0, 1, 2, 3, 4].map((i) => ({ src: `$photo:${i}`, alt: `Fixture ${i}`, caption: `caption ${i}` })),
};

const state = (page: Page): Promise<string | null> => page.locator(ROOT).getAttribute("data-anwyn-state");
const centre = (page: Page, index: number): Promise<{ x: number; y: number }> =>
  page
    .locator(PHOTO)
    .nth(index)
    .evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });

describe("develop in a real browser", () => {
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

  it("develops over time, then sleeps", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "develop");
    await page.waitForTimeout(300);
    const early = await screenshotBytes(page, ROOT);
    const first = await page.locator(PHOTO).first().getAttribute("data-anwyn-film");
    assert.ok(first === "developing" || first === "latent", `first photo is ${first}`);
    // Slow frames make it take longer: a frame never counts for more than 50 ms.
    await eventually(async () => (await state(page)) === "developed", "all of them developed", 120_000);
    const late = await screenshotBytes(page, ROOT);
    assert.ok(Math.abs(late - early) / Math.max(late, early) > 0.05, `${early} vs ${late}`);
    await untilAsleep(page);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("a dragged and released photo slides, stays on the table and stops", async () => {
    let from = { x: 0, y: 0 };
    let errors = (): string[] => [];
    const page = await untilThrown(async () => {
      const page = await browser.newPage();
      errors = watchErrors(page);
      await openHarness(page, server.url);
      await mount(page, "develop", quick);
      // The whole table has to be in view: a photo below the fold waits to be seen before it develops.
      await page.locator(ROOT).scrollIntoViewIfNeeded();
      await page.waitForFunction(
        (s) => document.querySelector(s)?.getAttribute("data-anwyn-state") === "developed",
        ROOT,
        { timeout: 20_000 },
      );
      from = await centre(page, 0);
      return { page, thrown: await fling(page, from, 200) };
    });
    await untilAsleep(page);
    const to = await centre(page, 0);
    // On from where it was let go. Thrown hard enough it comes back off the edge, so either way counts.
    const slid = Math.hypot(to.x - from.x - 200, to.y - from.y);
    assert.ok(slid > 20, `slid ${slid}px`);
    const box = await page.locator(ROOT).boundingBox();
    assert.ok(box);
    assert.ok(to.x < box.x + box.width && to.y > box.y && to.y < box.y + box.height);
    assert.equal(await framesDuring(page, 1000), 0);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("a photo dragged far past the edge stops inside the table", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "develop", quick);
    await page.waitForTimeout(5000);
    const from = await centre(page, 0);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(1270, from.y, { steps: 20 });
    await page.waitForTimeout(100);
    await page.mouse.up();
    await page.waitForTimeout(1000);
    const to = await centre(page, 0);
    const width = await page
      .locator(PHOTO)
      .first()
      .evaluate((el) => el.getBoundingClientRect().width);
    const box = await page.locator(ROOT).boundingBox();
    assert.ok(box);
    const root = await page.locator(ROOT).evaluate((el) => el.clientWidth);
    assert.ok(to.x <= box.x + root - 0.3 * width + 2, `centre ${to.x}, edge ${box.x + root}`);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("stops its loop while scrolled offscreen during development", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "develop");
    await page.waitForTimeout(1500);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(400);
    assert.equal(await framesDuring(page, 1000), 0);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("with reduced motion lies developed and still", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url, { reducedMotion: true });
    await mount(page, "develop");
    await page.waitForTimeout(800);
    assert.equal(await state(page), "still");
    const films = await page.locator(PHOTO).evaluateAll((els) => els.map((el) => el.getAttribute("data-anwyn-film")));
    assert.deepEqual(films, ["developed", "developed", "developed", "developed", "developed"]);
    const opacities = await page
      .locator(`${PHOTO} img`)
      .evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity));
    assert.ok(opacities.every((o) => o === "1"));
    assert.equal(await framesDuring(page, 1000), 0);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("picks the dark paper in a dark scheme", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url, { dark: true });
    await mount(page, "develop");
    const paper = await page
      .locator(ROOT)
      .evaluate((el) => getComputedStyle(el).getPropertyValue("--anwyn-develop-paper").trim());
    assert.equal(paper, "#e9e6de");
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
