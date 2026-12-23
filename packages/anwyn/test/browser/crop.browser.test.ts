import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import type { Cut } from "./crop.stage";
import {
  eventually,
  framesDuring,
  launch,
  mount,
  openHarness,
  untilAsleep,
  untilThrown,
  fling,
  watchErrors,
} from "./helpers";
import { startServer } from "./server";

/** How far the photo's edges are inside the frame's: nothing above zero means it covers the frame. */
const gap = (page: Page): Promise<number> =>
  page.evaluate(() => {
    const photo = document.querySelector(".anwyn-crop-photo")?.getBoundingClientRect();
    const frame = document.querySelector(".anwyn-crop-frame")?.getBoundingClientRect();
    if (!photo || !frame) return Infinity;
    return Math.max(
      photo.left - frame.left,
      frame.right - photo.right,
      photo.top - frame.top,
      frame.bottom - photo.bottom,
    );
  });

describe("crop in a real browser", () => {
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

  const open = async (props: Record<string, unknown> = {}): Promise<{ page: Page; errors: () => string[] }> => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "crop", props, { width: 400 });
    await page.locator('.anwyn-crop[data-anwyn-state="ready"]').waitFor();
    return { page, errors };
  };

  const cut = async (page: Page): Promise<Cut> => {
    await page.getByRole("button", { name: "Use photo" }).click();
    await page.waitForFunction(() => document.body.dataset.cut !== undefined);
    return JSON.parse((await page.evaluate(() => document.body.dataset.cut)) ?? "") as Cut;
  };

  it("cuts the left half out of a wide photo, and the picture flies to its place", async () => {
    const { page, errors } = await open({ flies: true });
    const stage = page.getByRole("group", { name: "Move the photo" });
    await stage.focus();
    for (let i = 0; i < 12; i++) await page.keyboard.press("Shift+ArrowRight");
    const result = await cut(page);
    assert.deepEqual(result.area, { x: 0, y: 0, width: 400, height: 400, turn: 0 });
    assert.equal(result.width, 400);
    assert.equal(result.height, 400);
    const [red, green, blue] = result.middle;
    assert.ok(red > 180 && green < 20 && blue < 20, result.middle.join());
    await eventually(async () => (await page.locator("[data-anwyn-crop-flight]").count()) === 0, "the flight lands");
    assert.equal(await page.locator("#target").evaluate((el) => getComputedStyle(el).opacity), "1");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("a throw glides on and rests inside the edges, and then nothing runs", async () => {
    let errors: () => string[] = () => [];
    let before = 0;
    const left = (page: Page): Promise<number> =>
      page.locator(".anwyn-crop-photo").evaluate((el) => el.getBoundingClientRect().left);
    const page = await untilThrown(async () => {
      const made = await open();
      errors = made.errors;
      const box = await made.page.locator(".anwyn-crop-stage").boundingBox();
      assert.ok(box);
      const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      await made.page.mouse.move(from.x, from.y);
      before = await left(made.page);
      const thrown = await fling(made.page, from, 80);
      return { page: made.page, thrown };
    });
    await untilAsleep(page);
    // Further than the finger took it.
    assert.ok((await left(page)) > before + 100);
    assert.ok((await gap(page)) < 1);
    assert.equal(await framesDuring(page, 300), 0);
    await eventually(
      async () => (await page.locator(".anwyn-crop-stage[data-anwyn-held]").count()) === 0,
      "the thirds go",
    );
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("turns with a real press, still covering the frame", async () => {
    const { page, errors } = await open({ ratio: 16 / 9 });
    const turn = page.getByRole("button", { name: "Turn" });
    await turn.hover();
    await turn.click();
    await turn.click();
    await turn.click();
    await untilAsleep(page);
    assert.ok((await gap(page)) < 1);
    assert.equal((await cut(page)).area.turn, 270);
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
