import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

/** Everywhere the link below is drawn from a press of Toggle until it rests; pressed again halfway if `twice`. */
const placesBelow = (page: Page, twice = false): Promise<number[]> =>
  page.evaluate(async (again) => {
    const below = document.querySelector('a[href="#below"]');
    const toggle = [...document.querySelectorAll("button")].find((el) => el.textContent === "Toggle");
    const at = (): number => below?.getBoundingClientRect().top ?? 0;
    const seen = [at()];
    const start = performance.now();
    let pressed = 1;
    toggle?.click();
    while (performance.now() - start < 1000) {
      await new Promise(requestAnimationFrame);
      if (again && pressed === 1 && performance.now() - start > 90) {
        pressed++;
        toggle?.click();
      }
      seen.push(at());
    }
    return seen;
  }, twice);
/** The banner above opens as the page is made, and would move what's measured. */
const settled = (page: Page): Promise<void> =>
  page.evaluate(async () => {
    await Promise.allSettled(document.getAnimations().map((move) => move.finished));
  });
const biggestStep = (places: number[]): number =>
  Math.max(...places.slice(1).map((place, i) => Math.abs(place - places[i])));

describe("alert in a real browser", () => {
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

  it("makes room and gives it back without a jump, the gap too", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "alert");
    await settled(page);
    const opening = await placesBelow(page);
    const shutting = await placesBelow(page);
    const far = opening[opening.length - 1] - opening[0];
    assert.ok(far > 60);
    assert.ok(Math.abs(shutting[shutting.length - 1] - opening[0]) < 0.5, "all the room is given back");
    for (const places of [opening, shutting]) assert.ok(biggestStep(places) < far * 0.7, "no single step does it");
    // The end is where a gap would jump: the last move is a small one.
    const moves = shutting.filter((place, i) => i === 0 || place !== shutting[i - 1]);
    assert.ok(Math.abs(moves[moves.length - 1] - moves[moves.length - 2]) < 12);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("turns back halfway", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "alert");
    await settled(page);
    const places = await placesBelow(page, true);
    assert.ok(Math.max(...places) > places[0]);
    assert.ok(Math.abs(places[places.length - 1] - places[0]) < 0.5);
    await page.close();
  });

  it("closes by its button, hands the focus on, and stays closed when it remembers", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "alert");
    const banner = page.locator(".anwyn-alert", { hasText: "Gale" });
    await banner.getByRole("button", { name: "Close" }).focus();
    await page.keyboard.press("Enter");
    await eventually(() => banner.isHidden(), "it closes");
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), "Toggle");
    await openHarness(page, server.url);
    await mount(page, "alert");
    assert.equal(await banner.isHidden(), true);
    await page.close();
  });
});
