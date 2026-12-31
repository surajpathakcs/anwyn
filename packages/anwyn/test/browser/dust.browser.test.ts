import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser } from "playwright-core";
import {
  engine,
  eventually,
  framesDuring,
  launch,
  mount,
  openHarness,
  screenshotBytes,
  untilAsleep,
  watchErrors,
} from "./helpers";
import { startServer } from "./server";

describe("dust in a real browser", () => {
  let browser: Browser;
  let server: Awaited<ReturnType<typeof startServer>>;
  let other: Awaited<ReturnType<typeof startServer>>;
  before(async () => {
    server = await startServer();
    other = await startServer();
    browser = await launch();
  });
  after(async () => {
    await browser.close();
    await server.close();
    await other.close();
  });

  const root = "#stage .anwyn-dust";

  async function open(options?: { reducedMotion?: boolean }) {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url, options);
    return { page, errors };
  }
  const stateOf = (page: Awaited<ReturnType<typeof open>>["page"]) =>
    page.locator(root).getAttribute("data-anwyn-state");
  const ready = async (page: Awaited<ReturnType<typeof open>>["page"]): Promise<void> => {
    await eventually(async () => (await stateOf(page)) === "ready", "it's ready");
    await untilAsleep(page);
  };

  it("gathers in, then sleeps; a pointer gust wakes it and it sleeps again", async () => {
    const { page, errors } = await open();
    await mount(page, "dust");
    await ready(page);
    assert.ok((await screenshotBytes(page, root)) > 6_000);
    assert.equal(await framesDuring(page, 500), 0);
    const box = await page.locator(root).boundingBox();
    assert.ok(box);
    await page.mouse.move(box.x + 10, box.y + box.height / 2);
    page.evaluate(() => window.__anwyn.resetFrames());
    await page.mouse.move(box.x + box.width - 10, box.y + box.height / 2, { steps: 10 });
    assert.ok((await page.evaluate(() => window.__anwyn.frames())) > 0);
    await page.mouse.move(box.x - 40, box.y - 40);
    await untilAsleep(page);
    assert.equal(await framesDuring(page, 500), 0);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("scatters on click and gathers back", async () => {
    const { page, errors } = await open();
    await mount(page, "dust");
    await ready(page);
    const box = await page.locator(root).boundingBox();
    assert.ok(box);
    await page.evaluate(() => window.__anwyn.resetFrames());
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await eventually(async () => (await page.evaluate(() => window.__anwyn.frames())) > 0, "it moves");
    await page.mouse.move(box.x - 40, box.y - 40);
    await untilAsleep(page);
    assert.equal(await framesDuring(page, 500), 0);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("scatters from the keyboard", async () => {
    const { page } = await open();
    await mount(page, "dust");
    await ready(page);
    await page.keyboard.press("Tab");
    await page.evaluate(() => window.__anwyn.resetFrames());
    await page.keyboard.press("Enter");
    await eventually(async () => (await page.evaluate(() => window.__anwyn.frames())) > 0, "it moves");
    await page.close();
  });

  it("with reduced motion shows the still mosaic and runs nothing", async () => {
    const { page, errors } = await open({ reducedMotion: true });
    await mount(page, "dust");
    await eventually(async () => (await stateOf(page)) === "still", "it's still");
    assert.equal(await page.locator(`${root} button`).count(), 0);
    assert.equal(await framesDuring(page, 1000), 0);
    assert.ok((await screenshotBytes(page, root)) > 6_000);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("falls back to the plain image for a cross-origin picture without CORS", async () => {
    const { page } = await open();
    const warnings: string[] = [];
    const errors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "warning" && m.text().startsWith("[anwyn]")) warnings.push(m.text());
      // Safari says this itself whenever pixels are refused, and there is no asking beforehand.
      const own = engine === "webkit" && m.text().startsWith("Unable to get image data from canvas");
      if (m.type() === "error" && !own) errors.push(m.text());
    });
    await mount(page, "dust", { src: `${other.url}/fixture.svg`, alt: "Fixture", loading: "eager" });
    await eventually(async () => (await stateOf(page)) === "fallback", "it falls back");
    assert.equal(await page.locator(`${root} button`).count(), 0);
    assert.equal(await page.locator(`${root} img`).evaluate((el) => getComputedStyle(el).opacity), "1");
    assert.equal(warnings.length, 1);
    assert.deepEqual(errors, []);
    await page.close();
  });

  it("runs nothing after unmount", async () => {
    const { page } = await open();
    await mount(page, "dust");
    await ready(page);
    await page.evaluate(() => {
      window.__anwyn.unmount();
    });
    assert.equal(await framesDuring(page, 500), 0);
    await page.close();
  });
});
