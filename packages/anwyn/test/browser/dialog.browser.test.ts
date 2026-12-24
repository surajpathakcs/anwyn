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
