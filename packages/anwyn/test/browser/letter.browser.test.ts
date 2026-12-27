import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, framesDuring, launch, mount, openHarness, pause, watchErrors } from "./helpers";
import { startServer } from "./server";

const ROOT = "#stage .anwyn-letter";

const state = (page: Page): Promise<string | null> => page.locator(ROOT).getAttribute("data-anwyn-state");
const untilState = (page: Page, want: string, timeout = 90_000): Promise<unknown> =>
  page.waitForFunction(
    ([sel, s]) => document.querySelector(sel as string)?.getAttribute("data-anwyn-state") === s,
    [ROOT, want],
    { timeout },
  );
/** Scrolls so the letter's top is at `fraction` of the viewport height (0 = top edge). */
const scrollTop = (page: Page, fraction: number): Promise<void> =>
  page.evaluate(
    ([sel, f]) => {
      const el = document.querySelector(sel as string);
      if (!el) return;
      window.scrollTo(0, window.scrollY + el.getBoundingClientRect().top - (f as number) * window.innerHeight);
    },
    [ROOT, fraction] as const,
  );
/** Scrolls so the letter's centre is at 50% of the viewport. */
const scrollCentre = (page: Page): Promise<void> =>
  page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return;
    const r = el.getBoundingClientRect();
    window.scrollTo(0, window.scrollY + r.top + r.height / 2 - window.innerHeight / 2);
  }, ROOT);
/** The top third's fold angle in degrees. Screenshots of a moving 3D sheet time out without a GPU; the angle doesn't. */
const topAngle = (page: Page): Promise<number> =>
  page.locator(ROOT).evaluate((el) => parseFloat(getComputedStyle(el).getPropertyValue("--anwyn-letter-top")));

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
    // Small, so frames are cheap: each one moves the letter 50ms at most, which is slow motion without a GPU.
    await page.setViewportSize({ width: 360, height: 480 });
    await openHarness(page, server.url);
    await mount(page, "letter", { children: "$text:1", seal: "A" }, { scrollIntoView: false, width: 320 });
    await pause(page, 300);
    assert.equal(await state(page), "folded");
    const foldedAngle = await topAngle(page);
    const foldedHeight = (await page.locator(ROOT).boundingBox())?.height ?? 0;

    await scrollCentre(page);
    await untilState(page, "opening");
    await page.waitForFunction(
      ([sel, folded]) => {
        const el = document.querySelector(sel as string);
        const angle = el ? parseFloat(getComputedStyle(el).getPropertyValue("--anwyn-letter-top")) : NaN;
        return Math.abs(angle) > 5 && Math.abs(angle) < Math.abs(folded as number) - 5;
      },
      [ROOT, foldedAngle] as const,
      { timeout: 90_000 },
    );
    await untilState(page, "open");
    assert.ok(Math.abs(await topAngle(page)) < 1, "the top third lies flat");
    assert.equal(await framesDuring(page, 500), 0);
    const openHeight = (await page.locator(ROOT).boundingBox())?.height ?? 0;
    assert.ok(Math.abs(openHeight - foldedHeight) <= 1, `height ${foldedHeight} vs ${openHeight}`);

    await scrollTop(page, 0.95);
    await untilState(page, "folding");
    await untilState(page, "folded");
    assert.notEqual(await page.locator(ROOT).getAttribute("data-anwyn-cracked"), null);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("lies open with reduced motion and runs nothing", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url, { reducedMotion: true });
    await mount(page, "letter", { children: "$text:3", seal: "A" });
    await eventually(async () => (await state(page)) === "still", "it's still");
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
    const paper = await page
      .locator(ROOT)
      .evaluate((el) => getComputedStyle(el).getPropertyValue("--anwyn-letter-paper").trim());
    assert.equal(paper, "#dcd5c7");
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
