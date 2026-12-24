import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("sidebar in a real browser", () => {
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

  const open = async (width: number, props: Record<string, unknown> = {}, dark = false) => {
    const page = await browser.newPage();
    await page.setViewportSize({ width: 1200, height: 800 });
    const errors = watchErrors(page);
    await openHarness(page, server.url, { dark });
    await mount(page, "sidebar", props, { width });
    // On a busy machine it may not be listening for keys yet.
    await page.locator(".anwyn-sidebar[data-anwyn-ready]").waitFor();
    return { page, errors };
  };
  const width = (page: Page) =>
    page
      .locator(".anwyn-sidebar-column")
      .first()
      .evaluate((el) => el.clientWidth);
  const icons = (page: Page) =>
    page.locator(".anwyn-sidebar-icon").evaluateAll((all) =>
      all.slice(0, 3).map((el) => {
        const { x, y } = el.getBoundingClientRect();
        return `${Math.round(x)},${Math.round(y)}`;
      }),
    );

  for (const rtl of [false, true])
    it(`folds without an icon moving${rtl ? ", right to left" : ""}`, async () => {
      const { page, errors } = await open(900, { rtl });
      const was = await icons(page);
      const full = await width(page);
      await page.keyboard.press("Control+b");
      await eventually(async () => (await width(page)) < full / 3, "folded");
      assert.deepEqual(await icons(page), was);
      assert.deepEqual(errors(), []);
      await page.close();
    });

  it("folded, resting on a folder opens its card beside it", async () => {
    const { page, errors } = await open(900);
    await page.keyboard.press("Control+b");
    await eventually(async () => (await width(page)) < 80, "folded");
    const rooms = page.getByRole("button", { name: "Rooms" });
    await rooms.hover();
    const link = page.locator(".anwyn-sidebar-card").getByRole("link", { name: "The Loft" });
    await link.waitFor();
    const from = await rooms.boundingBox();
    const to = await link.boundingBox();
    assert.ok(from && to && to.x > from.x + from.width);
    await page.keyboard.press("Escape");
    await link.waitFor({ state: "detached" });
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("in a narrow frame is a drawer that stays inside, and can be pulled closed", async () => {
    const { page, errors } = await open(360);
    const toggle = page.getByRole("button", { name: "Open menu" });
    await toggle.click();
    const drawer = page.getByRole("dialog", { name: "Main" });
    await drawer.waitFor();
    const stage = await page.locator("#stage").boundingBox();
    const panel = page.locator(".anwyn-sidebar-panel");
    await eventually(async () => {
      const at = await panel.boundingBox();
      return at !== null && stage !== null && Math.abs(at.x - stage.x) < 1;
    }, "arrived");
    const bed = await panel.locator('[data-anwyn-bed="current"]').boundingBox();
    assert.ok(bed && bed.height > 20, "the current page is marked in the drawer too");
    const box = await drawer.boundingBox();
    assert.ok(box && stage && box.width <= stage.width + 1 && box.height <= stage.height + 1);
    const at = await panel.boundingBox();
    assert.ok(at);
    await page.mouse.move(at.x + at.width - 30, at.y + 200);
    await page.mouse.down();
    await page.mouse.move(at.x + 10, at.y + 200, { steps: 6 });
    await page.mouse.up();
    await drawer.waitFor({ state: "detached" });
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("takes the dark palette", async () => {
    const { page } = await open(900, {}, true);
    const ground = await page.locator(".anwyn-sidebar-column").evaluate((el) => getComputedStyle(el).backgroundColor);
    assert.equal(ground, "rgb(31, 30, 27)");
    await page.close();
  });
});
