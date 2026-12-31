import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("resizable in a real browser", () => {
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

  const open = async (props: Record<string, unknown> = {}, width = 800) => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "resizable", props, { width });
    return { page, errors };
  };
  const box = async (page: Page, label: string) => {
    const found = await page.locator(`[role="group"][aria-label="${label}"]`).boundingBox();
    assert.ok(found, label);
    return found;
  };
  const edge = (page: Page, name: string) => page.getByRole("separator", { name });
  const near = (a: number, b: number) => Math.abs(a - b) < 3;

  for (const rtl of [false, true])
    it(`pulls both edges from where they cross, over an iframe${rtl ? ", right to left" : ""}`, async () => {
      const { page, errors } = await open({ rtl });
      const folders = await box(page, "Folders");
      const letter = await box(page, "Letter");
      const x = rtl ? folders.x : folders.x + folders.width;
      const y = letter.y + letter.height;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 60, y + 50, { steps: 5 });
      await page.mouse.move(x + 100, y - 60, { steps: 5 });
      await page.mouse.up();
      const wide = (await box(page, "Folders")).width;
      assert.ok(near(wide, folders.width + (rtl ? -100 : 100)), `${folders.width} to ${wide}`);
      assert.ok(near((await box(page, "Letter")).height, letter.height - 60));
      await page.mouse.move(x, y);
      assert.ok(near((await box(page, "Folders")).width, wide), "let go");
      assert.deepEqual(errors(), []);
      await page.close();
    });

  it("folds with a clear pull, and opens from its side", async () => {
    const { page, errors } = await open();
    const { x, y, width } = await box(page, "Folders");
    const at = y + 40;
    await edge(page, "Between Folders").hover({ position: { x: 0, y: 40 } });
    await page.mouse.down();
    await page.mouse.move(x + 90, at, { steps: 5 }); // its smallest is 120
    assert.ok(near((await box(page, "Folders")).width, 120), "holds at its smallest");
    await page.mouse.move(x + 40, at, { steps: 5 });
    await page.locator('[aria-label="Folders"][data-anwyn-folded]').waitFor({ state: "attached" });
    await page.mouse.up();
    await eventually(async () => (await box(page, "Letters")).width > 795, "all the room is the other's");
    await page.mouse.move(x + 4, at);
    await page.mouse.down();
    await page.mouse.move(x + 200, at, { steps: 5 });
    await page.mouse.up();
    await eventually(async () => near((await box(page, "Folders")).width, 198), "open where it was let go");
    await page.keyboard.press("Enter");
    await eventually(async () => (await box(page, "Folders")).width < 1, "folded by key");
    await edge(page, "Between Folders").dblclick({ position: { x: 0, y: 40 } });
    await eventually(async () => near((await box(page, "Folders")).width, width), "back to the start");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("counts every press of a key, however quick", async () => {
    const { page } = await open();
    const { width } = await box(page, "Folders");
    await edge(page, "Between Folders").focus();
    for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowRight");
    await eventually(async () => near((await box(page, "Folders")).width, width + 160), "20% further");
    await page.close();
  });

  it("stays under the pointer when the room changes during a pull", async () => {
    const { page } = await open();
    const { x, y, width } = await box(page, "Folders");
    await page.mouse.move(x + width, y + 40);
    await page.mouse.down();
    await page.mouse.move(x + 400, y + 40, { steps: 4 });
    // Narrower from both sides, as a centred page is.
    await page.evaluate(() => {
      const stage = document.getElementById("stage");
      if (stage) stage.style.width = "560px";
    });
    const off = async () => {
      const folders = await box(page, "Folders");
      return Math.abs(folders.x + folders.width - (x + 400));
    };
    await eventually(async () => (await off()) < 3, "under it without a move");
    await page.mouse.move(x + 430, y + 40);
    const folders = await box(page, "Folders");
    assert.ok(near(folders.x + folders.width, x + 430));
    await page.mouse.up();
    await page.close();
  });

  it("keeps its proportions and its least sizes as the room changes", async () => {
    const { page } = await open({ min: "10rem" });
    const setWidth = (width: number) =>
      page.evaluate((to) => {
        const stage = document.getElementById("stage");
        if (stage) stage.style.width = `${to}px`;
      }, width);
    await setWidth(1000);
    assert.ok(near((await box(page, "Folders")).width, 300));
    await setWidth(400);
    assert.ok(near((await box(page, "Folders")).width, 160));
    await setWidth(280);
    await eventually(async () => near((await box(page, "Folders")).width, 140), "both squeezed alike");
    const letters = await box(page, "Letters");
    const root = await page.locator("#stage").boundingBox();
    assert.ok(root && letters.x + letters.width <= root.x + root.width + 1);
    await page.close();
  });

  it("makes a stop of a pane that scrolls with nothing in it to stop at, as Safari doesn't by itself", async () => {
    const { page } = await open({}, 400);
    const stop = (label: string) =>
      page.locator(`[role="group"][aria-label="${label}"]`).evaluate((el) => el.getAttribute("tabindex"));
    await eventually(async () => (await stop("Letter")) === "0", "the letter can be scrolled by its keys");
    assert.equal(await stop("Reply"), null, "a frame is a stop already");
    await page.close();
  });
});
