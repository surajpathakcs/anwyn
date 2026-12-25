import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, untilAsleep, watchErrors } from "./helpers";
import { startServer } from "./server";

const shown = (page: Page): Promise<string> => page.locator(".anwyn-words-now").innerText();
const playing = (page: Page): Promise<boolean> =>
  page.locator(".anwyn-words-box[data-anwyn-playing]").count().then(Boolean);

describe("words in a real browser", () => {
  let browser: Browser;
  let server: Awaited<ReturnType<typeof startServer>>;
  before(async () => {
    server = await startServer();
    // Drawn as fast as it can be, ink and sand leave a browser without a graphics card no time to answer.
    browser = await launch({ frameLimit: true });
  });
  after(async () => {
    await browser.close();
    await server.close();
  });

  for (const effect of ["flip", "ink", "sand", "type", "mark", "scramble"]) {
    it(`${effect}: plays, leaves plain words behind, and sleeps`, async () => {
      const page = await browser.newPage();
      const errors = watchErrors(page);
      await openHarness(page, server.url);
      await mount(page, "words", { effect, words: ["writers", "two"], every: 0.3 });
      await eventually(async () => (await shown(page)).replace(/\s/g, "") === "two", "the last word");
      await eventually(async () => !(await playing(page)), "at rest", 20_000);
      await untilAsleep(page);
      const left = await page.locator(".anwyn-words-layer").evaluate((el) => el.childElementCount);
      assert.equal(left, effect === "mark" ? 1 : 0);
      assert.equal(await page.locator(".anwyn-words-box").evaluate((el: HTMLElement) => el.style.width), "");
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
      assert.deepEqual(errors(), []);
      await page.close();
    });
  }

  it("lets no line jump, at any width", async () => {
    const page = await browser.newPage({ viewport: { width: 700, height: 700 } });
    await openHarness(page, server.url);
    for (const width of [300, 420, 520, 640]) {
      const props = { effect: "scramble", words: ["two", "the walkers", "us", "writers"], every: 0.2, size: 32 };
      await mount(page, "words", { ...props, after: " and a table by the window, all year." }, { width });
      await eventually(() => playing(page), "the first change");
      // From the first change on, everything round the word stays on its line.
      const tops = await page.evaluate(async () => {
        const text = document.querySelector("#line")?.lastChild;
        if (!text) return [];
        const range = document.createRange();
        range.selectNodeContents(text);
        const seen = new Set<string>();
        for (const end = performance.now() + 3500; performance.now() < end;) {
          await new Promise(requestAnimationFrame);
          seen.add(
            [...range.getClientRects()]
              .map((r) => `${String(Math.round(r.top))}:${String(Math.round(r.width))}`)
              .join(),
          );
        }
        return [...seen];
      });
      assert.equal(tops.length, 1, `${String(width)}: ${tops.join(" | ")}`);
    }
    await page.close();
  });

  it("can be copied as a word, and holds still under a selection and a mouse", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "words", { words: ["writers", "two"], every: 1.5 });
    await page.locator(".anwyn-words").hover();
    await page.waitForTimeout(1900);
    const line = async (): Promise<string> =>
      page.evaluate(() => {
        const line = document.querySelector("#line");
        if (line) getSelection()?.selectAllChildren(line);
        return String(getSelection()).replace(/\s+/g, " ");
      });
    assert.equal(await line(), "A room for writers, by the sea.");
    await page.mouse.move(0, 0);
    await page.waitForTimeout(1900);
    assert.equal(await line(), "A room for writers, by the sea.");
    await page.evaluate(() => getSelection()?.removeAllRanges());
    await eventually(() => playing(page), "it goes on");
    await page.close();
  });

  it("starts at the right in Hebrew, and stands still with reduced motion", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await page.evaluate(() => (document.documentElement.dir = "rtl"));
    const props = { effect: "scramble", words: ["סופרים", "שניים"], before: "חדר ל", after: ".", every: 0.3 };
    await mount(page, "words", props);
    await eventually(() => playing(page), "a change");
    const off = await page.evaluate(() => {
      const right = (s: string): number => document.querySelector(s)?.getBoundingClientRect().right ?? 0;
      return right(".anwyn-words-layer") - right(".anwyn-words-box");
    });
    assert.ok(Math.abs(off) < 0.5);
    await openHarness(page, server.url, { reducedMotion: true });
    await mount(page, "words", { effect: "mark", words: ["writers", "two"], every: 0.2 });
    await eventually(async () => (await page.locator(".anwyn-words-mark").count()) === 1, "a finished mark");
    await page.waitForTimeout(600);
    assert.equal(await shown(page), "writers");
    assert.equal(await playing(page), false);
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
