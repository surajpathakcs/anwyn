import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

/** Where the line that says "return (" is on screen, and how many moves are running. */
const look = (page: Page): Promise<{ y: number; moving: number }> =>
  page.evaluate(() => {
    const line = Array.from(document.querySelectorAll("code > .anwyn-code-line")).find((el) =>
      el.textContent.includes("return ("),
    );
    return { y: line?.getBoundingClientRect().top ?? 0, moving: line?.getAnimations().length ?? 0 };
  });

/** Presses the step, stops every move `ms` in, and says where the line was before, and is then. */
const stepTo = (page: Page, ms: number): Promise<{ before: number; at: number }> =>
  page.evaluate((ms) => {
    const find = (): Element | undefined =>
      Array.from(document.querySelectorAll("code > .anwyn-code-line")).find((el) =>
        el.textContent.includes("return ("),
      );
    const y = (): number => find()?.getBoundingClientRect().top ?? 0;
    const before = y();
    document.querySelector<HTMLElement>("#stage button")?.click();
    return new Promise((resolve) => {
      queueMicrotask(() => {
        for (const move of find()?.getAnimations() ?? []) {
          move.pause();
          move.currentTime = ms;
        }
        resolve({ before, at: y() });
      });
    });
  }, ms);

describe("code in a real browser", () => {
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
  const open = async (width = 480, reducedMotion = false): Promise<{ page: Page; errors: () => string[] }> => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url, { reducedMotion });
    await mount(page, "code", {}, { width });
    return { page, errors };
  };

  it("a line that stayed sets out from where it was, also when turned round halfway, and lands", async () => {
    const { page, errors } = await open();
    const out = await stepTo(page, 0);
    assert.ok(Math.abs(out.at - out.before) < 1, `it jumped from ${out.before} to ${out.at}`);
    // Halfway there, and back again.
    await page.evaluate(() => {
      for (const move of document.getAnimations()) move.currentTime = 120;
    });
    const back = await stepTo(page, 0);
    assert.ok(Math.abs(back.at - back.before) < 1, `it jumped from ${back.before} to ${back.at}`);
    await page.evaluate(() => {
      for (const move of document.getAnimations()) move.finish();
    });
    const landed = await look(page);
    assert.deepEqual([Math.round(landed.y - out.before), landed.moving], [0, 0]);
    assert.equal(await page.locator(".anwyn-code-ghosts > *").count(), 0);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("fades out what left, and fades in another file", async () => {
    const { page } = await open();
    const [left, file] = await page.evaluate(async () => {
      const opacity = async (press: string, look: string): Promise<number[]> => {
        document.querySelector<HTMLElement>(press)?.click();
        await Promise.resolve();
        const el = document.querySelector(look);
        const [fade] = el?.getAnimations() ?? [];
        fade.pause();
        return [0, 1].map((share) => {
          fade.currentTime = share * Number(fade.effect?.getComputedTiming().duration) * 0.99;
          return Math.round(Number(el && getComputedStyle(el).opacity));
        });
      };
      return [
        await opacity("#stage button", ".anwyn-code-ghosts > *"),
        await opacity('[role="tab"]:nth-child(2)', '[role="tabpanel"] code'),
      ];
    });
    assert.deepEqual(left, [1, 0]);
    assert.deepEqual(file, [0, 1]);
    await page.close();
  });

  it("doesn't move with reduced motion", async () => {
    const { page } = await open(480, true);
    await page.getByRole("button", { name: "Step" }).click();
    assert.equal((await look(page)).moving, 0);
    await page.close();
  });

  it("copies a selection exactly as it is", async () => {
    const { page } = await open();
    await page.evaluate(() => {
      const code = document.querySelector("code");
      if (code) window.getSelection()?.selectAllChildren(code);
      // Last to hear of it. Read here and not from the clipboard, which other tests may be using.
      window.addEventListener("copy", (event) => {
        document.body.dataset.copied = event.clipboardData?.getData("text/plain");
      });
    });
    // The real key: Firefox gives a made-up copy event a clipboard of its own.
    await page.keyboard.press("ControlOrMeta+c");
    await page.waitForFunction(() => document.body.dataset.copied !== undefined);
    const text = await page.evaluate(() => document.body.dataset.copied);
    assert.equal(text, "export function Send() {\n  return (\n    <button>Send</button>\n  );\n}");
    await page.close();
  });

  it("scrolls a long line inside itself, by keyboard too", async () => {
    const { page } = await open(328);
    const long = page.locator(".anwyn-code-scroll").nth(1);
    const [own, tab, spills] = await long.evaluate((el) => [
      el.scrollWidth > el.clientWidth,
      (el as HTMLElement).tabIndex,
      document.documentElement.scrollWidth > document.documentElement.clientWidth,
    ]);
    assert.deepEqual([own, tab, spills], [true, 0, false]);
    assert.equal(await page.locator(".anwyn-code-scroll").first().getAttribute("tabindex"), null);
    await page.close();
  });
});
