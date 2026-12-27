import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import {
  eventually,
  fling,
  framesDuring,
  launch,
  mount,
  openHarness,
  untilAsleep,
  untilThrown,
  watchErrors,
} from "./helpers";
import { startServer } from "./server";

const piece = "glass-carousel";
const card = (page: Page, n: number) => page.getByRole("group", { name: `${n} of 6` });
const state = (page: Page, word: string) => page.locator(`.anwyn-glass[data-anwyn-state="${word}"]`).waitFor();
const at = async (page: Page): Promise<number> => Number(await page.locator("output").textContent());

/** How far a picture's middle is from the strip's. */
const off = (page: Page, n: number): Promise<number> =>
  card(page, n).evaluate((el) => {
    const a = el.getBoundingClientRect();
    const b = (el.parentElement ?? el).getBoundingClientRect();
    return Math.abs(a.left + a.width / 2 - b.left - b.width / 2);
  });

/** The colour the canvas shows at a place in the strip's window, from a screenshot. */
async function colourAt(page: Page, x: number, y: number): Promise<number[]> {
  const shot = await page.locator(".anwyn-glass-room").screenshot();
  return page.evaluate(
    async ([data, x, y]) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const pen = document.createElement("canvas").getContext("2d");
      pen?.drawImage(image, -x, -y);
      return [...(pen?.getImageData(0, 0, 1, 1).data ?? [])].slice(0, 3);
    },
    [shot.toString("base64"), x, y] as const,
  );
}
const near = (a: number[], b: number[]): boolean => a.every((v, i) => Math.abs(v - b[i]) < 12);

describe("glass carousel in a real browser", () => {
  let browser: Browser;
  let server: Awaited<ReturnType<typeof startServer>>;
  let other: Awaited<ReturnType<typeof startServer>>;
  before(async () => {
    server = await startServer();
    other = await startServer();
    browser = await launch();
  });
  after(async () => {
    await browser.close();
    await server.close();
    await other.close();
  });
  const open = async (
    options: Parameters<typeof openHarness>[2] = {},
    props?: Record<string, unknown>,
    width?: number,
  ): Promise<{ page: Page; errors: () => string[] }> => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url, options);
    await mount(page, piece, props, { width });
    return { page, errors };
  };

  it("bends the sides, leaves the middle flat, and then sleeps", async () => {
    const { page, errors } = await open();
    await state(page, "ready");
    await untilAsleep(page);
    // The room is 345 high and the pictures 300: they reach the top 22 px only where they bend.
    assert.ok(near(await colourAt(page, 450, 172), [0x7a, 0x4b, 0x3a]), "the first picture, in its own colour");
    const above = await colourAt(page, 450, 10);
    assert.ok(!near(await colourAt(page, 896, 10), above), "the side has risen");
    assert.equal(await framesDuring(page, 400), 0);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("is thrown, settles on a picture further on and does not follow its link", async () => {
    let errors = (): string[] => [];
    const page = await untilThrown(async () => {
      // Software draws every pixel here, and a throw has to be quick: a narrow strip has fewer.
      const opened = await open({}, undefined, 420);
      errors = opened.errors;
      await state(opened.page, "ready");
      const box = await card(opened.page, 1).boundingBox();
      assert.ok(box);
      return { page: opened.page, thrown: await fling(opened.page, { x: box.x + 200, y: box.y + 100 }, -120) };
    });
    await untilAsleep(page);
    assert.notEqual(await at(page), 0);
    assert.ok((await off(page, (await at(page)) + 1)) < 1);
    assert.equal(await page.evaluate(() => location.hash), "");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("goes round past the ends, and follows a link where it is seen", async () => {
    const { page } = await open();
    await state(page, "ready");
    await page.getByRole("button", { name: "Previous" }).click();
    await untilAsleep(page);
    assert.equal(await at(page), 5);
    assert.ok((await off(page, 6)) < 1);
    const box = await card(page, 6).boundingBox();
    assert.ok(box);
    await page.mouse.click(box.x + 50, box.y + 50);
    await eventually(() => page.evaluate(() => location.hash === "#room-6"), "the link followed");
    await page.close();
  });

  it("takes a sideways wheel and leaves the page's own", async () => {
    const { page } = await open();
    await state(page, "ready");
    const box = await page.locator(".anwyn-glass-room").boundingBox();
    assert.ok(box);
    await page.mouse.move(box.x + 450, box.y + 150);
    await page.mouse.wheel(90, 0); // less than half way, but meant
    await eventually(async () => (await at(page)) === 1, "the next picture");
    const before = await page.evaluate(() => scrollY);
    await page.mouse.wheel(0, 60);
    await eventually(() => page.evaluate((y) => scrollY > y, before), "the page scrolled");
    await page.close();
  });

  it("brings a link that gets the focus to the middle", async () => {
    const { page } = await open();
    await state(page, "ready");
    await page.locator(".anwyn-glass-room").focus();
    for (let i = 0; i < 3; i++) await page.keyboard.press("Tab");
    await untilAsleep(page);
    assert.equal(await at(page), 2);
    assert.ok((await off(page, 3)) < 1);
    await page.close();
  });

  it("is flat and at once with reduced motion", async () => {
    const { page, errors } = await open({ reducedMotion: true });
    await state(page, "still");
    await page.getByRole("button", { name: "Next" }).click();
    await page.waitForTimeout(80);
    assert.ok((await off(page, 2)) < 1);
    assert.equal(await page.locator(".anwyn-glass canvas").evaluate((el) => getComputedStyle(el).visibility), "hidden");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("stays flat, and still moves, with a picture it may not read", async () => {
    const own = "$photo:0";
    const { page, errors } = await open(
      {},
      {
        items: [
          { src: own, alt: "Ours" },
          { src: `${other.url.replace(/\/$/, "")}/fixture.svg`, alt: "Theirs" },
          { src: own, alt: "Ours too" },
        ],
      },
    );
    await eventually(
      () => page.evaluate(() => document.querySelector<HTMLElement>(".anwyn-glass")?.dataset.anwynState === "plain"),
      "the flat strip",
    );
    await page.waitForTimeout(500);
    await state(page, "plain");
    await page.getByRole("button", { name: "Next" }).click();
    await eventually(async () => (await at(page)) === 1, "the next picture");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("goes flat when the graphics card is lost, and bends again when it's back", async () => {
    const { page } = await open();
    await state(page, "ready");
    await page.locator(".anwyn-glass canvas").evaluate((canvas) => {
      const lose = (canvas as HTMLCanvasElement).getContext("webgl2")?.getExtension("WEBGL_lose_context");
      Object.assign(window, { lose });
      lose?.loseContext();
    });
    await state(page, "plain");
    await page.evaluate(() => (window as unknown as { lose: WEBGL_lose_context }).lose.restoreContext());
    await state(page, "ready");
    await page.close();
  });
});
