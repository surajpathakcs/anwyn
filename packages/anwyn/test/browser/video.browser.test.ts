import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const film = <T>(page: Page, read: (el: HTMLVideoElement) => T): Promise<T> =>
  page.locator(".anwyn-video-film").evaluate(read as (el: Element) => T);
const box = (page: Page, of: string): Promise<number[]> =>
  page
    .locator(of)
    .first()
    .evaluate((el) => {
      const { left, top, width } = el.getBoundingClientRect();
      return [left, top, width].map(Math.round);
    });
/** Presses something, or not, and stops its growing at a share of the way before a frame of it is drawn. */
const growAt = (page: Page, share: number, press?: string): Promise<void> =>
  page.evaluate(
    async ([share, press]) => {
      if (press) document.querySelector<HTMLElement>(press)?.click();
      await Promise.resolve();
      for (const move of document.getAnimations().filter(({ id }) => id === "anwyn-grow")) {
        move.pause();
        move.currentTime = share * Number(move.effect?.getComputedTiming().duration);
      }
    },
    [share, press] as const,
  );
const letGrow = (page: Page): Promise<void> =>
  page.evaluate(() => {
    for (const move of document.getAnimations()) if (move.id === "anwyn-grow") move.play();
  });
const near = (a: number[], b: number[]): boolean => a.every((n, i) => Math.abs(n - b[i]) <= 1);

describe("video in a real browser", () => {
  let browser: Browser;
  let server: Awaited<ReturnType<typeof startServer>>;
  before(async () => {
    server = await startServer();
    // With no limit on frames, a playing film can starve everything else that moves.
    browser = await launch({ frameLimit: true });
  });
  after(async () => {
    await browser.close();
    await server.close();
  });
  const open = async (
    props: Record<string, unknown> = {},
    { width = 480, ...options }: { width?: number; reducedMotion?: boolean; hasTouch?: boolean } = {},
  ): Promise<{ page: Page; errors: () => string[] }> => {
    const page = await browser.newPage({ viewport: { width: 1000, height: 640 }, hasTouch: options.hasTouch });
    const errors = watchErrors(page);
    await openHarness(page, server.url, options);
    await mount(page, "video", props, { width });
    await page.locator(".anwyn-video").evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
    return { page, errors };
  };
  const press = async (page: Page): Promise<void> => {
    await page.getByRole("button", { name: /^Play Colours/ }).click();
    await eventually(() => film(page, (el) => !el.paused && el.currentTime > 0), "it plays");
    // Until it has grown, nothing in it is where it will be.
    await eventually(
      () => page.evaluate(() => document.getAnimations().every(({ id }) => id !== "anwyn-grow")),
      "it has grown",
    );
  };

  it("grows from its exact place, turns round halfway without a jump, and goes back", async () => {
    const { page, errors } = await open();
    const home = await box(page, ".anwyn-video-still");
    await growAt(page, 0, ".anwyn-video-still");
    const start = await box(page, ".anwyn-video-frame");
    assert.ok(near(start, home), `it set out from ${String(start)}, not ${String(home)}`);

    await growAt(page, 0.2);
    const halfway = await box(page, ".anwyn-video-frame");
    await growAt(page, 0, '[aria-label="Close"]');
    const turned = await box(page, ".anwyn-video-frame");
    assert.ok(near(turned, halfway), `it jumped from ${String(halfway)} to ${String(turned)}`);
    await letGrow(page);
    await eventually(async () => (await page.locator("dialog[open]").count()) === 0, "it's gone");
    assert.deepEqual(await box(page, ".anwyn-video-still"), home);
    assert.equal(await film(page, (el) => el.paused), true);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("keeps the frame it stopped at, and carries on from there", async () => {
    const { page } = await open();
    await press(page);
    await page.keyboard.press("3");
    await eventually(() => film(page, (el) => !el.seeking && el.currentTime > 3), "it's there");
    // Gone after a while without a move, the controls come back with one.
    await page.mouse.move(500, 200);
    await page.keyboard.press("Escape");
    await eventually(async () => (await page.locator("dialog[open]").count()) === 0, "it's gone");
    assert.equal(
      await page.locator(".anwyn-video-still canvas").evaluate((el) => (el as HTMLCanvasElement).width),
      320,
    );
    // Nothing of the way back is left on it.
    assert.equal(await page.evaluate(() => document.getAnimations().filter(({ id }) => id === "anwyn-grow").length), 0);
    await press(page);
    assert.ok((await film(page, (el) => el.currentTime)) > 3);
    await page.close();
  });

  it("follows a hand on the timeline, shows its frame, and plays on", async () => {
    const { page } = await open();
    await press(page);
    await page.mouse.move(500, 200);
    const line = page.getByRole("slider", { name: "Timeline" });
    const at = await line.boundingBox();
    assert.ok(at);
    const y = at.y + at.height / 2;
    await page.mouse.move(at.x + at.width * 0.3, y);
    await page.locator(".anwyn-video-preview[data-anwyn-shown]").waitFor();
    await page.mouse.down();
    await page.mouse.move(at.x + at.width * 0.8, y, { steps: 12 });
    await eventually(() => film(page, (el) => Math.abs(el.currentTime - 8) < 0.1), "it's under the hand");
    assert.equal(await film(page, (el) => el.paused), true);
    // Near a chapter it's drawn to it.
    await page.mouse.move(at.x + at.width * 0.5 + 4, y, { steps: 4 });
    await eventually(() => film(page, (el) => el.currentTime === 5), "it's at the chapter");
    assert.match(await page.locator(".anwyn-video-peek").innerText(), /0:05\s*Two/);
    await page.mouse.up();
    await eventually(() => film(page, (el) => !el.paused && el.currentTime > 5), "it plays on");
    await page.close();
  });

  it("shows its captions, above the controls", async () => {
    const { page } = await open();
    await press(page);
    await page.keyboard.press("c");
    await page.keyboard.press("4");
    await page.locator(".anwyn-video-captions p", { hasText: "Second words" }).waitFor();
    const [words, line] = await Promise.all(
      [".anwyn-video-captions", ".anwyn-video-timeline"].map((of) => page.locator(of).boundingBox()),
    );
    assert.ok(words && line && words.y + words.height <= line.y + line.height / 2);
    await page.close();
  });

  it("melts its controls away while it plays, and never while it's paused", async () => {
    const { page } = await open();
    await press(page);
    // On a slow machine ten seconds can be over before they leave.
    await film(page, (el) => void (el.loop = true));
    await page.mouse.move(500, 200);
    const frame = page.locator(".anwyn-video-frame");
    await eventually(async () => (await frame.getAttribute("data-anwyn-quiet")) !== null, "they leave");
    await page.mouse.move(520, 210);
    assert.equal(await frame.getAttribute("data-anwyn-quiet"), null);
    await page.mouse.click(520, 210);
    assert.equal(await film(page, (el) => el.paused), true);
    await page.waitForTimeout(400);
    await page.evaluate(() => window.__anwyn.resetFrames());
    await page.waitForTimeout(2600);
    assert.equal(await frame.getAttribute("data-anwyn-quiet"), null);
    assert.equal(await page.evaluate(() => window.__anwyn.frames()), 0);
    await page.close();
  });

  it("goes back by itself at the end", async () => {
    const { page } = await open();
    await press(page);
    await page.keyboard.press("9");
    await page.getByRole("button", { name: "Play Colours again" }).waitFor();
    await eventually(async () => (await page.locator("dialog[open]").count()) === 0, "it's gone");
    await page.close();
  });

  it("plays in place, at 360 px, without a sideways scroll", async () => {
    const { page, errors } = await open({ opens: "inline" }, { width: 328, reducedMotion: true });
    await press(page);
    assert.equal(await page.locator("dialog").count(), 0);
    const [bar, frame] = await Promise.all([".anwyn-video-bar", ".anwyn-video-frame"].map((of) => box(page, of)));
    assert.deepEqual([bar[0], bar[2]], [frame[0], frame[2]]);
    assert.ok(await page.locator(".anwyn-video-bar").evaluate((el) => el.scrollWidth <= el.clientWidth));
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("says when a film isn't there", async () => {
    const { page } = await open({ src: "/none.mp4" });
    await page.getByRole("button", { name: /^Play Colours/ }).click();
    await page.getByRole("alert").waitFor();
    await page.close();
  });
});
