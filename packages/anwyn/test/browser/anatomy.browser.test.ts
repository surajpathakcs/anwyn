import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { framesDuring, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const NOTE = "div · 320 × 96 · p 24 32 · flex row · gap 16 · px";

describe("anatomy in a real browser", () => {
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

  const shown = (page: Page, state = "shown"): Promise<unknown> =>
    page.waitForFunction((s) => document.querySelector(".anwyn-an")?.getAttribute("data-anwyn-state") === s, state, {
      timeout: 30_000,
    });
  const texts = (page: Page): Promise<string[]> =>
    page.$$eval(".anwyn-an text", (els) => els.map((e) => e.textContent));
  const frames = (page: Page, n: number): Promise<void> =>
    page.evaluate(async (count) => {
      for (let i = 0; i < count; i++) await new Promise<void>((r) => requestAnimationFrame(() => r()));
    }, n);
  /** How far apart the two elements' boxes are on their worst side, in px. */
  const gap = (page: Page, drawn: string, real: string): Promise<number> =>
    page.evaluate(
      ([a, b]) => {
        const x = document.querySelector(a)?.getBoundingClientRect();
        const y = document.querySelector(b)?.getBoundingClientRect();
        if (!x || !y) return Infinity;
        return Math.max(
          Math.abs(x.left - y.left),
          Math.abs(x.top - y.top),
          Math.abs(x.right - y.right),
          Math.abs(x.bottom - y.bottom),
        );
      },
      [drawn, real],
    );

  async function ready(options: { reducedMotion?: boolean; dark?: boolean } = {}, props?: Record<string, unknown>) {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url, options);
    await mount(page, "anatomy", props);
    return { page, errors };
  }

  it("draws the measurements of the real element", async () => {
    const { page, errors } = await ready();
    await shown(page);
    const all = await texts(page);
    for (const want of ["320", "96", "24", "32", "third 64 × 48", NOTE]) assert.ok(all.includes(want), `text ${want}`);
    assert.equal(all.filter((t) => t === "16").length, 1);
    assert.ok((await gap(page, "path.anwyn-an-box", "#box")) <= 1);
    assert.ok((await gap(page, "path.anwyn-an-marked", "#box-c")) <= 1);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("leaves the layout alone", async () => {
    const { page } = await ready();
    await shown(page);
    const facts = await page.evaluate(() => {
      const box = document.getElementById("box");
      const c = document.getElementById("box-c");
      return {
        parent: box?.parentElement?.id,
        last: c?.matches(":last-child"),
        w: box?.offsetWidth,
        h: box?.offsetHeight,
      };
    });
    assert.deepEqual(facts, { parent: "stage", last: true, w: 320, h: 96 });
    await page.close();
  });

  it("follows a page scroll", async () => {
    const { page } = await ready();
    await shown(page);
    await page.evaluate(() => window.scrollBy(0, 200));
    await frames(page, 2);
    assert.ok((await gap(page, "path.anwyn-an-box", "#box")) <= 1);
    await page.close();
  });

  it("follows content that moves it without a scroll", async () => {
    const { page } = await ready();
    await shown(page);
    await page.addStyleTag({ content: "html { overflow-anchor: none }" });
    await page.evaluate(() => {
      const spacer = document.getElementById("spacer-top");
      if (spacer) spacer.style.height = `${spacer.offsetHeight + 50}px`;
    });
    await frames(page, 3);
    assert.ok((await gap(page, "path.anwyn-an-box", "#box")) <= 1);
    await page.close();
  });

  it("measures again when the element resizes", async () => {
    const { page } = await ready();
    await shown(page);
    await page.evaluate(() => {
      const box = document.getElementById("box");
      if (box) box.style.width = "400px";
    });
    await page.waitForFunction(
      () => [...document.querySelectorAll(".anwyn-an text")].some((t) => t.textContent === "400"),
      null,
      { timeout: 30_000 },
    );
    await page.close();
  });

  it("is clipped where its scroll container clips", async () => {
    const { page } = await ready();
    await shown(page);
    await page.evaluate(() => {
      const stage = document.getElementById("stage");
      if (stage) stage.style.cssText += ";overflow:auto;height:60px";
    });
    await frames(page, 3);
    const inside = await page.evaluate(() => {
      const clip = document.querySelector(".anwyn-an-clip")?.getBoundingClientRect();
      const stage = document.getElementById("stage");
      if (!clip || !stage) return false;
      const left = stage.getBoundingClientRect().left + stage.clientLeft;
      const top = stage.getBoundingClientRect().top + stage.clientTop;
      return (
        clip.left >= left - 1 &&
        clip.top >= top - 1 &&
        clip.right <= left + stage.clientWidth + 1 &&
        clip.bottom <= top + stage.clientHeight + 1
      );
    });
    assert.ok(inside);
    await page.close();
  });

  it("shows on hover and goes when the pointer leaves", async () => {
    const { page, errors } = await ready({}, { children: "$box" });
    assert.equal(await page.locator(".anwyn-an").count(), 0);
    const box = await page.locator("#box").boundingBox();
    assert.ok(box);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await shown(page, "drawing");
    await page.mouse.move(2, 2);
    await page.waitForFunction(() => !document.querySelector(".anwyn-an"), null, { timeout: 30_000 });
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("costs nothing while idle and after unmount", async () => {
    const { page, errors } = await ready();
    await shown(page);
    assert.equal(await framesDuring(page, 500), 0);
    await page.evaluate(() => {
      window.__anwyn.unmount();
    });
    assert.equal(await page.locator(".anwyn-an").count(), 0);
    assert.equal(await framesDuring(page, 500), 0);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("appears complete at once with reduced motion", async () => {
    const { page } = await ready({ reducedMotion: true });
    await shown(page, "still");
    assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
    await page.close();
  });

  it("uses the dark palette", async () => {
    const { page } = await ready({ dark: true });
    await shown(page);
    const accent = await page.evaluate(() => {
      const root = document.querySelector(".anwyn-an");
      return root ? getComputedStyle(root).getPropertyValue("--anwyn-an-accent").trim() : "";
    });
    assert.equal(accent, "#8eabc9");
    await page.close();
  });
});
