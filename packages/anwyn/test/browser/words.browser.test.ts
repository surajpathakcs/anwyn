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

  it("is held by a tap, by its button and by the focus on the link it's in", async () => {
    const page = await (await browser.newContext({ hasTouch: true })).newPage();
    await openHarness(page, server.url);
    const props = { effect: "type", words: ["a", "b"], every: 0.2, loop: Infinity };
    const changes = (): Promise<number> =>
      page.locator(".anwyn-words-now").evaluate(async (el) => {
        let n = 0;
        const seen = new MutationObserver(() => n++);
        seen.observe(el, { childList: true, characterData: true, subtree: true });
        await new Promise((done) => setTimeout(done, 2500));
        seen.disconnect();
        return n;
      });
    const settled = (): Promise<void> => page.waitForTimeout(1600);
    await mount(page, "words", props);
    assert.ok((await changes()) > 0, "goes on by itself");
    const button = page.locator(".anwyn-words-pause");
    assert.notEqual(await button.evaluate((el) => getComputedStyle(el).clipPath), "none");
    await page.keyboard.press("Tab");
    assert.equal(await button.evaluate((el) => getComputedStyle(el).clipPath), "none");
    await page.keyboard.press("Enter");
    await settled();
    assert.equal(await changes(), 0, "its button");
    await page.keyboard.press("Enter");
    assert.ok((await changes()) > 0, "and goes on");
    await page.locator(".anwyn-words-box").tap();
    await settled();
    assert.equal(await changes(), 0, "tapped");
    await page.locator(".anwyn-words-box").tap();
    assert.ok((await changes()) > 0, "tapped again");
    await mount(page, "words", { ...props, link: true });
    assert.equal(await button.count(), 0);
    assert.ok((await changes()) > 0);
    await page.keyboard.press("Tab");
    await settled();
    assert.equal(await changes(), 0, "the focus on its link");
    await page.context().close();
  });

  it("fits its line and moves nothing round it, however long the phrase", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    const words = ["two", "travelling writers who stay", "the dog"];
    for (const effect of ["flip", "scramble", "type", "sand"]) {
      for (const width of [320, 520]) {
        await page.setViewportSize({ width: width + 40, height: 700 });
        const props = { effect, words, every: 0.2, size: 28, before: "Come and stay in a room for " };
        await mount(page, "words", { ...props, after: " and stay as long as you like." }, { width });
        const seen = await page.evaluate(async () => {
          const heights = new Set<number>();
          let side = 0;
          const last = (): boolean =>
            document.querySelector("[data-anwyn-resting] [data-anwyn-playing]") === null &&
            document.querySelector("[data-anwyn-resting]") !== null;
          for (const end = performance.now() + 40_000; performance.now() < end && !last();) {
            await new Promise(requestAnimationFrame);
            heights.add(Math.round(document.querySelector("#line")?.getBoundingClientRect().height ?? 0));
            side = Math.max(side, document.documentElement.scrollWidth - window.innerWidth);
          }
          return { heights: [...heights], side, over: last() };
        });
        assert.deepEqual({ ...seen, heights: seen.heights.length }, { heights: 1, side: 0, over: true }, effect);
      }
    }
    // One long word has smaller letters.
    await mount(page, "words", { words: "travelling", size: 56 }, { width: 300 });
    const [box, line] = await page.evaluate(() =>
      [".anwyn-words-box", "#line"].map((s) => document.querySelector(s)?.getBoundingClientRect().width ?? 0),
    );
    assert.ok(box <= line && box > line * 0.8, `${String(box)} in ${String(line)}`);
    await page.close();
  });

  it("keeps an Arabic phrase on its board, one flap for each word", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await page.evaluate(() => (document.documentElement.dir = "rtl"));
    await mount(page, "words", { words: ["مرحبا", "صباح الخير"], before: "غرفة ", after: ".", every: 0.3 });
    const sizes = (): Promise<number[]> =>
      page.evaluate(() =>
        [".anwyn-words-now", ".anwyn-words-layer", ".anwyn-words-box"].map((s, i) =>
          i < 2
            ? document.querySelectorAll(`${s} .anwyn-words-cell`).length
            : Math.round(document.querySelector(s)?.getBoundingClientRect().width ?? 0),
        ),
      );
    const [cells, , width] = await sizes();
    assert.equal(cells, 2);
    await eventually(() => playing(page), "a change");
    assert.deepEqual(await sizes(), [2, 2, width]);
    await page.close();
  });

  it("leaves an emoji its colours in ink and sand", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    for (const effect of ["ink", "sand"]) {
      await mount(page, "words", {
        words: ["🟥🟥", "🟥🟥🟥"],
        before: "",
        after: "",
        effect,
        every: 0.3,
        when: "mount",
      });
      await eventually(() => playing(page), "a change");
      // Between the words there may be nothing to see, but never an emoji in black.
      let most = 0;
      for (let i = 0; i < 6; i++) {
        await page.waitForTimeout(150);
        const shot = (await page.locator("#line").screenshot()).toString("base64");
        const [red, dark] = await page.evaluate(async (data) => {
          const image = new Image();
          image.src = `data:image/png;base64,${data}`;
          await image.decode();
          const ctx = document.createElement("canvas").getContext("2d");
          if (!ctx) return [0, 0];
          ctx.canvas.width = image.width;
          ctx.canvas.height = image.height;
          ctx.drawImage(image, 0, 0);
          const px = ctx.getImageData(0, 0, image.width, image.height).data;
          const count = [0, 0];
          for (let i = 0; i < px.length; i += 4) {
            if (px[i] > 150 && px[i + 1] < 100) count[0]++;
            if (px[i] < 100) count[1]++;
          }
          return count;
        }, shot);
        assert.ok(dark < 30, `${effect}: ${String(dark)} dark`);
        most = Math.max(most, red);
      }
      assert.ok(most > 300, `${effect}: ${String(most)} red`);
    }
    await page.close();
  });

  it("draws its board without what a graphics card is slow to learn", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "words", { words: ["writers", "two"], every: 0.3 });
    await eventually(() => playing(page), "a change");
    // How long that takes is another matter on every machine: 0.5 s for the gradients and shadows on ours.
    const dear = await page.locator(".anwyn-words-box").evaluate((box) =>
      [box, ...box.querySelectorAll("*")].flatMap((el) =>
        [undefined, "::before", "::after"].flatMap((part) => {
          const { backgroundImage, boxShadow, filter } = getComputedStyle(el, part);
          return /gradient/.test(backgroundImage) || boxShadow !== "none" || filter !== "none" ? [el.className] : [];
        }),
      ),
    );
    assert.deepEqual(dear, []);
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
