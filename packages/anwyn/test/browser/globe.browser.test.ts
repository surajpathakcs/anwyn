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
    const before = await facing(page);
    const top = await page.evaluate(() => scrollY);
    await swipe(0, -100);
    assert.ok((await page.evaluate(() => scrollY)) > top + 40, "the page scrolls");
    assert.equal(await facing(page), before);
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
    await page.addInitScript(() => {
      const w = window as unknown as { read: number };
      w.read = 0;
      const decode = window.createImageBitmap.bind(window);
      window.createImageBitmap = ((...args: Parameters<typeof decode>) => {
        w.read++;
        return decode(...args);
      }) as typeof window.createImageBitmap;
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
        return kind === "webgl2" ? null : (get as (...a: unknown[]) => unknown).call(this, kind, ...rest);
      } as typeof get;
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
    const colour = await page.locator(".anwyn-globe-plain").evaluate((el) => {
      const { width, height } = el as HTMLCanvasElement;
      const ctx = (el as HTMLCanvasElement).getContext("2d");
      return [...(ctx?.getImageData(width / 2, height / 2, 1, 1).data ?? [])];
    });
    assert.ok(Math.max(...colour.slice(0, 3)) > 40, `Nairobi at noon: ${colour.join()}`);
    assert.equal(await page.locator('.anwyn-globe-stage[data-anwyn-state="still"]').count(), 1);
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
      const lose = document.querySelector("canvas")?.getContext("webgl2")?.getExtension("WEBGL_lose_context");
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
