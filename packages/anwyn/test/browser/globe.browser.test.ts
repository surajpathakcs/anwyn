import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { engine, eventually, framesDuring, launch, mount, openHarness, untilAsleep, watchErrors } from "./helpers";
import { startServer } from "./server";

const NOON = Date.UTC(2026, 5, 21, 12);
const facing = async (page: Page): Promise<number> =>
  Number(await page.getByRole("slider").getAttribute("aria-valuenow"));
const drawn = (page: Page): Promise<void> =>
  eventually(
    async () => (await page.locator('.anwyn-globe-stage[data-anwyn-state="ready"]').count()) > 0,
    "it's drawn",
    20_000,
  );

const sharp = (page: Page): Promise<void> =>
  eventually(
    async () => (await page.locator(".anwyn-globe-stage[data-anwyn-sharp]").count()) > 0,
    "the photographs are up",
    20_000,
  );

/** Keeps the page's WebGL contexts in `window.contexts`. With `none`, there are none to be had. */
const keepContexts = (page: Page, none = false): Promise<unknown> =>
  page.addInitScript((none) => {
    const kept = new Set<WebGL2RenderingContext>();
    (window as unknown as Kept).contexts = kept;
    const { prototype } = HTMLCanvasElement;
    const get = prototype.getContext as (...args: unknown[]) => unknown;
    prototype.getContext = function (this: unknown, ...args: unknown[]) {
      const webgl = args[0] === "webgl2";
      const got = webgl && none ? null : Reflect.apply(get, this, args);
      if (webgl && got) kept.add(got as WebGL2RenderingContext);
      return got;
    } as never;
  }, none);
interface Kept {
  contexts: Set<WebGL2RenderingContext>;
}
const contexts = (page: Page): Promise<number> =>
  page.evaluate(() => [...(window as unknown as Kept).contexts].filter((gl) => !gl.isContextLost()).length);

describe("globe in a real browser", () => {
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
  const open = async (
    props: Record<string, unknown> = {},
    options: { reducedMotion?: boolean; hasTouch?: boolean; width?: number } = {},
  ): Promise<{ page: Page; errors: () => string[] }> => {
    // Software draws every pixel here, so there are few.
    const page = await browser.newPage({ viewport: { width: 420, height: 640 }, hasTouch: options.hasTouch });
    const errors = watchErrors(page);
    await keepContexts(page);
    await openHarness(page, server.url, options);
    await mount(page, "globe", { at: NOON, ...props }, { width: options.width ?? 300 });
    return { page, errors };
  };

  it("draws the world, brings the photographs up, and rests once its routes are there", async () => {
    const { page, errors } = await open();
    await drawn(page);
    await sharp(page);
    await untilAsleep(page, 25_000);
    assert.ok(((await page.locator('path[data-anwyn-line="air"]').getAttribute("d")) ?? "").length > 200);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("turns under the mouse, and a press on a name chooses its place", async () => {
    const { page, errors } = await open({ defaultSelected: "skye", routes: [] });
    await drawn(page);
    const before = await facing(page);
    const box = await page.locator(".anwyn-globe-ball").boundingBox();
    assert.ok(box);
    const [x, y] = [box.x + box.width / 2, box.y + box.height * 0.75];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 80, y, { steps: 5 });
    // Held still before letting go: no push.
    await page.waitForTimeout(150);
    await page.mouse.up();
    await untilAsleep(page, 25_000);
    const turned = (await facing(page)) - before;
    assert.ok(turned > 20 && turned < 50, `turned by ${String(turned)}`);
    const name = page.locator(".anwyn-globe-tag[data-anwyn-shown]", { hasText: "Nairobi" });
    const tag = await name.boundingBox();
    assert.ok(tag);
    await page.mouse.click(tag.x + tag.width / 2, tag.y + tag.height / 2);
    await eventually(async () => (await facing(page)) === 37, "it faces Nairobi", 20_000);
    assert.equal(await page.getByRole("button", { name: /Nairobi/ }).getAttribute("aria-pressed"), "true");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("lets a finger scroll the page, and turns for one that goes sideways", { skip: engine !== "chrome" }, async () => {
    const { page } = await open({ routes: [], defaultSelected: "skye" }, { hasTouch: true });
    await drawn(page);
    const cdp = await page.context().newCDPSession(page);
    const swipe = async (dx: number, dy: number): Promise<void> => {
      const box = await page.locator(".anwyn-globe-ball").boundingBox();
      assert.ok(box);
      const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
      for (let i = 1; i <= 8; i++)
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x: x + (dx * i) / 8, y: y + (dy * i) / 8 }],
        });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await untilAsleep(page, 25_000);
    };
    const text = (): Promise<string | null> => page.getByRole("slider").getAttribute("aria-valuetext");
    const before = await facing(page);
    const words = await text();
    const top = await page.evaluate(() => scrollY);
    await swipe(0, -100);
    assert.ok((await page.evaluate(() => scrollY)) > top + 40, "the page scrolls");
    assert.equal(await text(), words, "the world doesn't tip");
    await swipe(-90, 0);
    assert.notEqual(await facing(page), before);
    await page.close();
  });

  it("brings what has the focus to this side of the world, and goes straight there with reduced motion", async () => {
    const { page, errors } = await open({ defaultSelected: "skye", turn: true }, { reducedMotion: true });
    await drawn(page);
    await untilAsleep(page, 25_000);
    const home = await facing(page);
    await page.getByRole("slider").focus();
    for (let i = 0; i < 12; i++) await page.keyboard.press("ArrowRight");
    await untilAsleep(page, 25_000);
    assert.notEqual(await facing(page), home);
    await page.getByRole("link", { name: "Four rooms" }).focus();
    await untilAsleep(page, 25_000);
    assert.equal(await facing(page), home);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("fetches no photographs until it's near, and paints the world itself without WebGL", async () => {
    const page = await browser.newPage({ viewport: { width: 420, height: 640 } });
    const errors = watchErrors(page);
    await keepContexts(page, true);
    await page.addInitScript(() => {
      const w = window as unknown as { read: number };
      w.read = 0;
      const decode = window.createImageBitmap.bind(window);
      window.createImageBitmap = ((...args: Parameters<typeof decode>) => {
        w.read++;
        return decode(...args);
      }) as typeof window.createImageBitmap;
      addEventListener("DOMContentLoaded", () => {
        document.body.style.paddingTop = "3000px";
      });
    });
    await openHarness(page, server.url);
    await mount(
      page,
      "globe",
      { at: NOON, routes: [], defaultSelected: "nairobi" },
      { width: 300, scrollIntoView: false },
    );
    const read = (): Promise<number> => page.evaluate(() => (window as unknown as { read: number }).read);
    await page.waitForTimeout(300);
    assert.equal(await read(), 0);
    await page.locator(".anwyn-globe").scrollIntoViewIfNeeded();
    await sharp(page);
    assert.equal(await read(), 4);
    const colour = await page.locator(".anwyn-globe-canvas").evaluate((el) => {
      const ctx = new OffscreenCanvas(9, 9).getContext("2d");
      ctx?.drawImage(el as HTMLCanvasElement, 0, 0, 9, 9);
      return [...(ctx?.getImageData(4, 4, 1, 1).data ?? [])];
    });
    assert.ok(Math.max(...colour.slice(0, 3)) > 40, `Nairobi at noon: ${colour.join()}`);
    assert.equal(await page.locator('.anwyn-globe-stage[data-anwyn-state="still"]').count(), 1);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("turns without WebGL at a pace the page can stand, and is as fine as ever once it rests", async () => {
    const page = await browser.newPage({ viewport: { width: 420, height: 640 } });
    const errors = watchErrors(page);
    await keepContexts(page, true);
    // How large each painting was, and how long it kept the page.
    await page.addInitScript(() => {
      const w = window as unknown as { painted: { across: number; at: number }[] };
      w.painted = [];
      const { prototype } = CanvasRenderingContext2D;
      const put = prototype.putImageData as (...args: unknown[]) => void;
      prototype.putImageData = function (this: unknown, ...args: unknown[]) {
        w.painted.push({ across: (args[0] as ImageData).width, at: performance.now() });
        Reflect.apply(put, this, args);
      };
    });
    const painted = (): Promise<{ across: number; at: number }[]> =>
      page.evaluate(() => (window as unknown as { painted: { across: number; at: number }[] }).painted);
    await openHarness(page, server.url);
    await mount(page, "globe", { at: NOON, routes: [], turn: true }, { width: 300 });
    await sharp(page);
    await eventually(async () => (await painted()).length > 40, "it turns", 20_000);
    const gaps = (await painted())
      .slice(-20)
      .map(({ at }, i, all) => (i ? at - all[i - 1].at : 0))
      .sort((a, b) => a - b);
    // WebKit runs in a container without a graphics card here, too slowly to time anything.
    if (engine !== "webkit") assert.ok(gaps[10] < 34, `${gaps[10].toFixed(0)} ms from one to the next`);
    await page.getByRole("slider").focus();
    await untilAsleep(page, 25_000);
    assert.equal((await painted()).at(-1)?.across, 320);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("draws many with one context, and gives it back when the last one goes", async () => {
    const { page, errors } = await open({ routes: [] });
    // One of the app's own, which the browser would take away first.
    await page.evaluate(() => document.createElement("canvas").getContext("webgl2"));
    await drawn(page);
    assert.equal(await contexts(page), 2);
    for (let i = 1; i <= 20; i++) {
      await mount(page, "globe", { at: NOON, routes: [], which: i }, { width: 200 });
      assert.ok((await contexts(page)) <= 2);
    }
    await mount(page, "globe", { at: NOON, routes: [], many: 3 }, { width: 120 });
    for (let i = 0; i < 3; i++) {
      const one = page.locator(".anwyn-globe-stage").nth(i);
      await one.evaluate((el) => el.scrollIntoView({ block: "center" }));
      await eventually(async () => (await one.getAttribute("data-anwyn-state")) === "ready", "it's drawn", 20_000);
    }
    assert.equal(await contexts(page), 2);
    await page.evaluate(() => window.__anwyn.unmount());
    await eventually(async () => (await contexts(page)) === 1, "only the app's own is left");
    await mount(page, "globe", { at: NOON, routes: [] }, { width: 200 });
    await sharp(page);
    assert.equal(await contexts(page), 2);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("stops out of view, and survives a lost context", async () => {
    const { page, errors } = await open({ turn: true, routes: [] });
    await drawn(page);
    assert.ok((await framesDuring(page, 600)) > 0);
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(400);
    assert.equal(await framesDuring(page, 600), 0);
    await page.locator(".anwyn-globe").evaluate((el) => el.scrollIntoView({ block: "center" }));
    await page.evaluate(() => {
      const [gl] = (window as unknown as Kept).contexts;
      const lose = gl.getExtension("WEBGL_lose_context");
      lose?.loseContext();
      setTimeout(() => lose?.restoreContext(), 700);
    });
    await eventually(
      async () => (await page.locator('.anwyn-globe-stage[data-anwyn-state="still"]').count()) > 0,
      "the still picture takes over",
    );
    await drawn(page);
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
