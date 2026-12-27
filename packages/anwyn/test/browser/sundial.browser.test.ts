import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, framesDuring, launch, mount, openHarness, untilAsleep, watchErrors } from "./helpers";
import { startServer } from "./server";

/** 15:00 in Kathmandu. Props replace the harness defaults, so the place is given too. */
const FIXED = {
  latitude: 27.7172,
  longitude: 85.324,
  timeZone: "Asia/Kathmandu",
  place: "Kathmandu",
  time: Date.UTC(2026, 11, 21, 9, 15),
};
const dial = ".anwyn-sundial-dial";
const valueNow = (page: Page): Promise<number> =>
  page.locator(dial).evaluate((el) => Number(el.getAttribute("aria-valuenow")));
const shadowD = (page: Page): Promise<string | null> =>
  page.locator(".anwyn-sundial-shadow path").evaluate((el) => el.getAttribute("d"));

describe("sundial", () => {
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

  it("mounts with the live time, no errors", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "sundial");
    await page.waitForSelector(`${dial}[role="slider"]`);
    const state = await page.locator(".anwyn-sundial").getAttribute("data-anwyn-state");
    assert.ok(["day", "twilight", "night"].includes(state ?? ""));
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("casts the shadow away from the sun", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "sundial", FIXED);
    await page.waitForSelector(".anwyn-sundial-shadow path[d]");
    const r = await page.evaluate(() => {
      const box = (document.querySelector(".anwyn-sundial-shadow path") as SVGGraphicsElement).getBBox();
      const pin = document.querySelector(".anwyn-sundial-pin") as SVGGraphicsElement;
      const p = pin.getBBox();
      return { cx: box.x + box.width / 2, cy: box.y + box.height / 2, px: p.x + p.width / 2, py: p.y + p.height / 2 };
    });
    assert.ok(r.cx > r.px, "right of the pin");
    assert.ok(r.cy < r.py, "above the pin");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("scrubs on hover and eases back", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "sundial", FIXED);
    await page.waitForSelector(".anwyn-sundial-shadow path[d]");
    const before = await shadowD(page);
    const box = await page.locator(dial).boundingBox();
    assert.ok(box);
    await page.evaluate(() => window.__anwyn.resetFrames());
    await page.mouse.move(box.x + 2, box.y + box.height / 2);
    for (let i = 1; i <= 10; i++)
      await page.mouse.move(box.x + (box.width * i) / 10 - 2, box.y + box.height / 2, { steps: 2 });
    assert.ok((await page.evaluate(() => window.__anwyn.frames())) > 0);
    await eventually(async () => (await shadowD(page)) !== before, "the shadow moves");
    await page.mouse.move(box.x - 40, box.y - 40);
    // Back at the start first: a slow machine can take a while to notice the pointer has left.
    await page.waitForFunction(
      (d) => document.querySelector(".anwyn-sundial-shadow path")?.getAttribute("d") === d,
      before,
    );
    await untilAsleep(page);
    assert.equal(await valueNow(page), 900);
    assert.equal(await framesDuring(page, 400), 0);
    await page.close();
  });

  it("moves with the keyboard", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "sundial", FIXED);
    await page.waitForSelector(`${dial}[role="slider"]`);
    await page.locator(dial).focus();
    for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowRight");
    await untilAsleep(page);
    await eventually(async () => (await valueNow(page)) === 960, "an hour later");
    await page.close();
  });

  it("draws no frames under reduced motion, and keys still move it", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url, { reducedMotion: true });
    await mount(page, "sundial", FIXED);
    await page.waitForSelector(`${dial}[role="slider"]`);
    assert.equal(await framesDuring(page, 1000), 0);
    await page.locator(dial).focus();
    await page.keyboard.press("ArrowRight");
    await eventually(async () => (await valueNow(page)) === 915, "a quarter later");
    await page.close();
  });

  it("uses the dark stone in a dark scheme", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url, { dark: true });
    await mount(page, "sundial", FIXED);
    const v = await page
      .locator(".anwyn-sundial")
      .evaluate((el) => getComputedStyle(el).getPropertyValue("--anwyn-sundial-face-hi").trim());
    assert.equal(v, "#34322d");
    await page.close();
  });

  it("keeps only every third hour number on a small dial", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "sundial", FIXED, { width: 240 });
    await page.waitForSelector(".anwyn-sundial-label-minor", { state: "attached" });
    const display = await page
      .locator(".anwyn-sundial-label-minor")
      .first()
      .evaluate((el) => getComputedStyle(el).display);
    assert.equal(display, "none");
    await page.close();
  });
});
