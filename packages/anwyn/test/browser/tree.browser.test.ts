import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Locator, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const item = (page: Page, name: string): Locator => page.getByRole("treeitem", { name, exact: true });
const rowOf = (page: Page, name: string): Locator => item(page, name).locator("> .anwyn-tree-row");
const height = async (target: Locator): Promise<number> => (await target.boundingBox())?.height ?? 0;

describe("tree in a real browser", () => {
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

  const open = async (props: { many?: number } = {}): Promise<{ page: Page; errors: () => string[] }> => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "tree", props, { width: 320 });
    return { page, errors };
  };

  it("opens a folder like a drawer, and the bed stays with the chosen row", async () => {
    const { page, errors } = await open();
    const folder = item(page, "rooms");
    const shut = await height(folder);
    await rowOf(page, "home.html").hover();
    await rowOf(page, "home.html").click();
    await rowOf(page, "rooms").hover();
    await rowOf(page, "rooms").click();
    await eventually(async () => (await height(folder)) > shut * 2.5, "the folder opened");
    await rowOf(page, "home.html").click();
    const bed = page.locator(".anwyn-tree-chosen");
    await eventually(async () => {
      const a = await bed.boundingBox();
      const b = await rowOf(page, "home.html").boundingBox();
      return a !== null && b !== null && Math.abs(a.y - b.y) < 1;
    }, "the bed is under the chosen row");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("is walked by keys, and a closed folder's insides are out of reach", async () => {
    const { page } = await open();
    await page.keyboard.press("Tab");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("aria-label")), "loft.md");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowDown");
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("aria-label")), "photos");
    await page.close();
  });

  it("drags a file into a folder with the mouse", async () => {
    const { page, errors } = await open();
    await rowOf(page, "home.html").scrollIntoViewIfNeeded();
    const to = await rowOf(page, "photos").boundingBox();
    assert.ok(to);
    await rowOf(page, "home.html").hover();
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
    assert.equal(await page.locator("[data-anwyn-into]").count(), 1);
    await page.mouse.up();
    await eventually(async () => (await item(page, "home.html").getAttribute("aria-level")) === "2", "it moved in");
    assert.equal(await page.locator("[data-anwyn-carrying]").count(), 0);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("scrolls what it's in while a file is held near the edge", async () => {
    const { page, errors } = await open({ many: 40 });
    const frame = page.locator("[data-box]");
    await frame.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
    const box = await frame.boundingBox();
    assert.ok(box);
    await rowOf(page, "home.html").hover();
    await page.mouse.down();
    await page.mouse.move(box.x + 80, box.y + box.height - 6, { steps: 6 });
    const top = (): Promise<number> => frame.evaluate((el) => el.scrollTop);
    await eventually(async () => (await top()) > 200, "it scrolled down");
    await page.mouse.move(box.x + 80, box.y + 8, { steps: 6 });
    await eventually(async () => (await top()) === 0, "and back up");
    // Called off: it isn't moved, and letting go afterwards chooses nothing.
    await page.keyboard.press("Escape");
    await page.mouse.up();
    assert.equal(await page.locator("[aria-selected=true], [data-anwyn-carrying]").count(), 0);
    assert.equal(await item(page, "home.html").getAttribute("aria-level"), "1");
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
