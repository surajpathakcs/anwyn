import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

/** The heading's size and where what follows it sits. */
const place = (page: Page): Promise<number[]> =>
  page.evaluate(() => {
    const head = document.querySelector<HTMLElement>(".anwyn-headline");
    const next = document.querySelector<HTMLElement>("#after");
    return [head?.offsetWidth ?? 0, head?.offsetHeight ?? 0, next?.offsetTop ?? 0];
  });
const arrived = (page: Page): Promise<void> =>
  eventually(async () => (await page.locator(".anwyn-headline[data-done]").count()) === 1, "arrived");

describe("headline in a real browser", () => {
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

  it("shifts nothing: the same size before, during and after", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    // Every size the heading ever has is written down.
    await page.evaluate(() => {
      const sizes = new Set<string>();
      Object.assign(window, { sizes });
      new MutationObserver(() => {
        const head = document.querySelector<HTMLElement>(".anwyn-headline");
        if (head) sizes.add(`${head.offsetWidth}x${head.offsetHeight}`);
      }).observe(document.body, { subtree: true, childList: true, attributes: true });
    });
    await mount(page, "headline", { when: "mount" });
    await arrived(page);
    assert.equal(await page.evaluate(() => (window as unknown as { sizes: Set<string> }).sizes.size), 1);
    assert.equal(await page.locator(".anwyn-headline-w").count(), 0);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("cuts no descender or accent once a line is up", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "headline", { when: "mount" });
    await page.waitForSelector(".anwyn-headline-w");
    // Held at the end of the movement, masked; then the mask is taken away. The two must look the same.
    await page.evaluate(() => {
      for (const a of document.getAnimations()) {
        a.pause();
        a.currentTime = Number(a.effect?.getComputedTiming().endTime) - 0.01;
      }
    });
    const head = page.locator(".anwyn-headline");
    await head.scrollIntoViewIfNeeded();
    const box = await head.boundingBox();
    assert.ok(box);
    const clip = { x: box.x, y: box.y - 30, width: box.width, height: box.height + 60 };
    const masked = await page.screenshot({ clip });
    await page.addStyleTag({ content: ".anwyn-headline-w { clip-path: none !important }" });
    assert.ok(masked.equals(await page.screenshot({ clip })), "the mask cuts into the letters");
    await page.close();
  });

  it("waits to be scrolled to, and wraps anew when narrowed afterwards", async () => {
    const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
    await openHarness(page, server.url);
    await mount(page, "headline", {}, { scrollIntoView: false });
    await page.locator(".anwyn-headline").evaluate((el) => el.scrollIntoView({ block: "start" }));
    await arrived(page);
    const [, tall] = await place(page);
    await page.evaluate(() => {
      const stage = document.getElementById("stage");
      if (stage) stage.style.width = "320px";
    });
    const [width, taller] = await place(page);
    assert.equal(width, 320);
    assert.ok(taller > tall);
    assert.ok(await page.locator(".anwyn-headline").evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
    await page.getByRole("link", { name: "guest house" }).hover();
    await page.getByRole("link", { name: "guest house" }).click();
    await page.close();
  });
});
