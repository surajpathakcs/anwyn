import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { framesDuring, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const ROOT = "#stage .anwyn-letter";

const state = (page: Page): Promise<string | null> => page.locator(ROOT).getAttribute("data-anwyn-state");
const untilState = (page: Page, want: string, timeout = 2500): Promise<unknown> =>
  page.waitForFunction(([sel, s]) => document.querySelector(sel as string)?.getAttribute("data-anwyn-state") === s, [ROOT, want], { timeout });
/** Scrolls so the letter's top is at `fraction` of the viewport height (0 = top edge). */
const scrollTop = (page: Page, fraction: number): Promise<void> =>
  page.evaluate(([sel, f]) => {
    const el = document.querySelector(sel as string);
    if (!el) return;
    window.scrollTo(0, window.scrollY + el.getBoundingClientRect().top - (f as number) * window.innerHeight);
  }, [ROOT, fraction] as const);
/** Scrolls so the letter's centre is at 50% of the viewport. */
const scrollCentre = (page: Page): Promise<void> =>
  page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return;
    const r = el.getBoundingClientRect();
    window.scrollTo(0, window.scrollY + r.top + r.height / 2 - window.innerHeight / 2);
  }, ROOT);
const shot = (page: Page): Promise<Buffer> => page.locator(ROOT).screenshot({ type: "png" });

describe("letter in a real browser", () => {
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

  it("folds up below the fold, opens as it scrolls into place and folds again on the way back", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "letter", { children: "$text:3", seal: "A" });
    await page.waitForTimeout(300);
    assert.equal(await state(page), "folded");
    const foldedShot = await shot(page);
    const foldedHeight = (await page.locator(ROOT).boundingBox())?.height ?? 0;

    await scrollCentre(page);
    await page.waitForFunction(([sel]) => document.querySelector(sel as string)?.getAttribute("data-anwyn-state") === "opening", [ROOT], { timeout: 1500 });
    await page.waitForTimeout(600);
    const midShot = await shot(page);
    await untilState(page, "open");
    const openShot = await shot(page);
    assert.ok(!foldedShot.equals(midShot), "mid-opening differs from folded");
    assert.ok(!openShot.equals(midShot), "mid-opening differs from open");
    assert.ok(!openShot.equals(foldedShot), "open differs from folded");
    assert.equal(await framesDuring(page, 500), 0);
    const openHeight = (await page.locator(ROOT).boundingBox())?.height ?? 0;
    assert.ok(Math.abs(openHeight - foldedHeight) <= 1, `height ${foldedHeight} vs ${openHeight}`);

    await scrollTop(page, 0.95);
    await untilState(page, "folding", 1500);
    await untilState(page, "folded", 3000);
    assert.notEqual(await page.locator(ROOT).getAttribute("data-anwyn-cracked"), null);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("lies open with reduced motion and runs nothing", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url, { reducedMotion: true });
    await mount(page, "letter", { children: "$text:3", seal: "A" });
    await page.waitForTimeout(500);
    assert.equal(await state(page), "still");
    await scrollCentre(page);
    assert.equal(await framesDuring(page, 800), 0);
    assert.equal(await state(page), "still");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("uses the dark paper in the dark scheme", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url, { dark: true });
    await mount(page, "letter", { children: "$text:3", seal: "A" });
    const paper = await page.locator(ROOT).evaluate((el) => getComputedStyle(el).getPropertyValue("--anwyn-letter-paper").trim());
    assert.equal(paper, "#dcd5c7");
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
