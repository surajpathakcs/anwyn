import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { framesDuring, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const gone = (page: Page) => page.waitForFunction(() => !document.querySelector("dialog"));
const atRest = (page: Page) =>
  page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== "running"));

describe("dialog in a real browser", () => {
  let browser: Browser;
  let server: Awaited<ReturnType<typeof startServer>>;
  before(async () => {
    server = await startServer();
    browser = await launch({ frameLimit: true });
  });
  after(async () => {
    await browser.close();
    await server.close();
  });

  const start = async (side?: string) => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "dialog", { side });
    return { page, errors, opener: page.getByRole("button", { name: "Leave" }) };
  };

  it("starts over its button, turns round halfway, and gives the focus back", async () => {
    const { page, errors, opener } = await start();
    const button = await opener.boundingBox();
    // Catch it at its very first moment, however slow the machine: its centre is the button's.
    const catching = page.evaluate(
      () =>
        new Promise<{ x: number; y: number }>((resolve) => {
          const look = (): void => {
            const el = document.querySelector("dialog");
            const moves = document.getAnimations().filter(({ id }) => id === "anwyn-dialog");
            if (!el || !moves.length) {
              setTimeout(look);
              return;
            }
            // WebKit is a little ahead of the time it's given, unless it's paused.
            for (const move of moves) {
              move.pause();
              move.currentTime = 0;
            }
            const box = el.getBoundingClientRect();
            for (const move of moves) move.play();
            resolve({ x: box.x + box.width / 2, y: box.y + box.height / 2 });
          };
          look();
        }),
    );
    await opener.click();
    const first = await catching;
    assert.ok(button);
    assert.ok(Math.abs(first.x - (button.x + button.width / 2)) < 1);
    assert.ok(Math.abs(first.y - (button.y + button.height / 2)) < 1);
    await page.keyboard.press("Escape");
    await gone(page);
    assert.equal(await opener.evaluate((el) => el === document.activeElement), true);
    assert.equal(await opener.evaluate((el) => getComputedStyle(el).opacity), "1");

    await opener.click();
    await atRest(page);
    assert.equal(await framesDuring(page, 300), 0);
    await page.mouse.click(4, 4);
    await gone(page);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("glides to its new size when what's in it changes, and turns round smoothly", async () => {
    const { page, errors, opener } = await start();
    await opener.click();
    await atRest(page);
    /** Its height before something in it changes, then at the start, the middle and the end of the way. */
    const change = (px: number) =>
      page.evaluate(async (px) => {
        const dialog = document.querySelector("dialog");
        const body = document.querySelector<HTMLElement>(".anwyn-dialog-body");
        if (!dialog || !body) throw new Error("It is not open");
        const before = dialog.offsetHeight;
        // Caught as it starts: on a busy machine it can be over before the next frame.
        const glide = await new Promise<Animation>((resolve, reject) => {
          const late = setTimeout(() => reject(new Error("It didn't glide")), 5000);
          dialog.animate = (...how) => {
            const animation = Element.prototype.animate.apply(dialog, how);
            if (animation.id === "anwyn-dialog-size") {
              animation.pause();
              clearTimeout(late);
              resolve(animation);
            }
            return animation;
          };
          body.style.paddingBottom = `${px}px`;
        });
        Reflect.deleteProperty(dialog, "animate");
        const at = [0, 180, 439].map((time) => {
          glide.currentTime = time;
          return dialog.offsetHeight;
        });
        glide.play();
        return [before, ...at];
      }, px);
    const check = ([before, start, middle, end]: number[]): void => {
      assert.ok(Math.abs(end - before) > 100, "it changes size");
      assert.ok(Math.abs(start - before) <= 1, "from the size it had");
      assert.ok(Math.min(before, end) < middle && middle < Math.max(before, end), "by way of those between");
    };
    check(await change(200));
    await atRest(page);
    check(await change(28));
    await atRest(page);
    assert.equal(await framesDuring(page, 300), 0);
    // Closed while it's still growing, it leaves all the same.
    void change(200).catch(() => {});
    await page.waitForTimeout(80);
    await page.keyboard.press("Escape");
    await gone(page);
    assert.equal(await opener.evaluate((el) => getComputedStyle(el).opacity), "1");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("a drawer goes home when let go early, and leaves when pulled far enough", async () => {
    const { page, errors, opener } = await start("bottom");
    await opener.click();
    await atRest(page);
    const top = async (): Promise<number> => (await page.locator("dialog").boundingBox())?.y ?? NaN;
    const home = await top();
    const pull = async (by: number): Promise<void> => {
      await page.mouse.move(400, home + 30);
      await page.mouse.down();
      await page.mouse.move(400, home + 30 + by, { steps: 4 });
      await page.waitForTimeout(150); // so it's let go, not thrown
      assert.ok(Math.abs((await top()) - home - by) < 1, "it follows the hand");
      await page.mouse.up();
    };
    await pull(30);
    await atRest(page);
    assert.ok(Math.abs((await top()) - home) < 1);
    await pull(200);
    await gone(page);
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
