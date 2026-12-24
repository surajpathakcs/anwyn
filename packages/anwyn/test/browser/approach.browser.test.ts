import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("approach in a real browser", () => {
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

  async function open({ reducedMotion = false, script = false } = {}): Promise<{ page: Page; errors: () => string[] }> {
    const page = await browser.newPage({ viewport: { width: 1000, height: 800 } });
    const errors = watchErrors(page);
    await openHarness(page, server.url, { reducedMotion });
    if (script) {
      // As in a browser without scroll timelines.
      await page.evaluate(() => {
        CSS.supports = () => false;
      });
      await page.addStyleTag({ content: ".anwyn-approach { animation: none !important; }" });
    }
    await mount(page, "approach", {}, { width: 1000 });
    return { page, errors };
  }

  /** Scrolls to `p` of the way, 1.5 windows of 800 px in all. */
  const scrollTo = (page: Page, p: number): Promise<void> =>
    page.evaluate((at) => {
      const top = document.querySelector(".anwyn-approach")?.getBoundingClientRect().top ?? 0;
      window.scrollTo({ top: window.scrollY + top + at * 1200, behavior: "instant" });
    }, p);

  const picture = (page: Page) =>
    page.evaluate(() => {
      const style = (selector: string): CSSStyleDeclaration =>
        getComputedStyle(document.querySelector(selector) as Element);
      return {
        p: Number(style(".anwyn-approach").getPropertyValue("--anwyn-approach-p")),
        clip: style(".anwyn-approach-window").clipPath,
        scale: Number(style(".anwyn-approach-media").scale),
        inert: document.querySelector(".anwyn-approach-words")?.hasAttribute("inert"),
      };
    });

  for (const script of [false, true]) {
    it(`opens the frame as the page scrolls, ${script ? "by script" : "by CSS"}`, async () => {
      const { page, errors } = await open({ script });
      for (const [p, scale] of [
        [0, 1.15],
        [0.5, 1.0389],
        [1, 1],
      ]) {
        await scrollTo(page, p);
        await eventually(async () => {
          const now = await picture(page);
          return Math.abs(now.p - p) < 0.01 && Math.abs(now.scale - scale) < 0.005 && now.inert === p < 0.8;
        }, `the picture at ${p}`);
      }
      assert.match((await picture(page)).clip, /^inset\(0px/);
      await page.getByRole("link", { name: "See the rooms" }).hover();
      await page.getByRole("link", { name: "See the rooms" }).click();
      assert.match(page.url(), /#rooms$/);
      assert.deepEqual(errors(), []);
      await page.close();
    });
  }

  it("is still with reduced motion: no tall section, words in reach", async () => {
    const { page, errors } = await open({ reducedMotion: true });
    const height = await page.evaluate(() => document.querySelector(".anwyn-approach")?.clientHeight ?? 0);
    assert.ok(height > 0 && height < 1400, `${height} tall`);
    assert.equal((await picture(page)).inert, false);
    assert.equal((await picture(page)).clip, "none");
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
