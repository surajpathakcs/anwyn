import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Locator, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, pause, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("flow diagram in a real browser", () => {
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
  const open = async (width: number, props = {}): Promise<Page> => {
    const page = await browser.newPage({ viewport: { width: Math.max(width, 400), height: 800 } });
    await openHarness(page, server.url);
    await mount(page, "flow", props, { width });
    await page.locator(".anwyn-flow-step").first().waitFor();
    await pause(page, 100);
    return page;
  };
  const step = (page: Page, id: string): Locator => page.locator(`[data-anwyn-flow-step="${id}"]`);
  const middle = async (at: Locator): Promise<[number, number]> => {
    const box = await at.boundingBox();
    assert.ok(box);
    return [box.x + box.width / 2, box.y + box.height / 2];
  };

  for (const width of [900, 360])
    it(`shows every step, none on another, in ${String(width)}px`, async () => {
      for (const direction of ["auto", "right", "down"]) {
        const page = await open(width, { direction });
        const words = await page.locator(".anwyn-flow-title").first().boundingBox();
        assert.ok((words?.height ?? 0) > 13, "it opens large enough to be read");
        await page.getByRole("button", { name: "Show all of it" }).click();
        await pause(page, 350);
        const { out, over } = await page.evaluate(() => {
          const stage = document.querySelector(".anwyn-flow")?.getBoundingClientRect() ?? new DOMRect();
          const all = [...document.querySelectorAll(".anwyn-flow-step")].map((el) => el.getBoundingClientRect());
          return {
            out: all.filter(
              (b) => b.left < stage.left || b.top < stage.top || b.right > stage.right || b.bottom > stage.bottom,
            ).length,
            over: all.filter((a, i) =>
              all
                .slice(i + 1)
                .some((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom),
            ).length,
          };
        });
        assert.deepEqual({ out, over }, { out: 0, over: 0 }, direction);
        await page.close();
      }
    });

  it("carries a step with the mouse, true to it when zoomed, and puts it back on Escape", async () => {
    const page = await open(900);
    const errors = watchErrors(page);
    await page.getByRole("button", { name: "Zoom out" }).click();
    await pause(page, 350);
    const pay = step(page, "Pay");
    const [x, y] = await middle(pay);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 20, y + 10);
    const [fromX, fromY] = await middle(pay);
    await page.mouse.move(x + 80, y + 70, { steps: 4 });
    const [toX, toY] = await middle(pay);
    assert.ok(Math.abs(toX - fromX - 60) < 2 && Math.abs(toY - fromY - 60) < 2, "it stays under the pointer");
    await page.mouse.up();
    const [stayX] = await middle(pay);
    assert.ok(Math.abs(stayX - toX) < 2);
    await page.mouse.down();
    await page.mouse.move(x, y, { steps: 3 });
    await page.keyboard.press("Escape");
    await page.mouse.up();
    const [backX] = await middle(pay);
    assert.ok(Math.abs(backX - toX) < 2, "Escape puts it back");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("draws a line from a handle, and by keyboard", async () => {
    const page = await open(900);
    const lines = page.locator("output");
    const [x, y] = await middle(page.getByRole("button", { name: "Join Refuse to another step" }));
    const [toX, toY] = await middle(step(page, "Tell"));
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(toX, toY, { steps: 5 });
    assert.equal(await page.locator(".anwyn-flow-loose").count(), 1);
    await page.mouse.up();
    assert.match((await lines.textContent()) ?? "", /Refuse>Tell/);

    await page.getByRole("button", { name: "Join Ask to another step" }).press("Enter");
    await step(page, "Pay").press("Enter");
    assert.match((await lines.textContent()) ?? "", /Ask>Pay/);
    await step(page, "Pay").press("Delete");
    assert.doesNotMatch((await lines.textContent()) ?? "", /Pay/);
    await page.close();
  });

  it("leaves a plain wheel to the page, zooms with Ctrl, and moves when the sheet is dragged", async () => {
    const page = await open(900);
    await page.evaluate(() => (document.body.style.minHeight = "3000px"));
    const ask = step(page, "Ask");
    const width = async (): Promise<number> => (await ask.boundingBox())?.width ?? 0;
    const stage = page.locator(".anwyn-flow-stage");
    const box = await stage.boundingBox();
    assert.ok(box);
    await page.mouse.move(box.x + 30, box.y + 30);
    const was = await width();
    await page.keyboard.down("Control");
    await page.mouse.wheel(0, 40);
    await page.keyboard.up("Control");
    await eventually(async () => (await width()) < was, "it's smaller");
    await pause(page, 100);
    const [before] = await middle(ask);
    await page.mouse.down();
    await page.mouse.move(box.x + 90, box.y + 30, { steps: 3 });
    await page.mouse.up();
    assert.ok(Math.abs((await middle(ask))[0] - before - 60) < 2);
    await page.getByRole("button", { name: "Show all of it" }).click();
    await eventually(async () => Math.abs((await width()) - was) < 1, "it's as it was");
    await page.mouse.wheel(0, 200);
    await eventually(() => page.evaluate(() => scrollY > 0), "the page scrolls");
    await page.close();
  });

  it("carries one of 300 steps without a stutter", async () => {
    const page = await open(900, { many: 300 });
    await pause(page, 300);
    const [x, y] = await middle(step(page, "0"));
    await page.mouse.move(x, y);
    await page.mouse.down();
    const start = Date.now();
    await page.mouse.move(x + 120, y + 60, { steps: 30 });
    const each = (Date.now() - start) / 30;
    await page.mouse.up();
    // This runs on the development React, about three times slower here than what visitors get. Drawing every step again took 180.
    assert.ok(each < 130, `${each.toFixed(1)} ms a move`);
    await page.close();
  });
});
