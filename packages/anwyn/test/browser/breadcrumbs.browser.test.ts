import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, pause, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("breadcrumbs in a real browser", () => {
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

  const open = async (width: number, props: Record<string, unknown> = {}) => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "breadcrumbs", props, { width });
    await page.locator("[data-anwyn-placed]").waitFor();
    return { page, errors };
  };
  const showing = (page: Page) =>
    page.locator("[data-anwyn-crumb]").evaluateAll((all) => all.filter((el) => !(el as HTMLElement).inert).length);
  const setWidth = (page: Page, width: number) =>
    page.evaluate((to) => {
      const stage = document.getElementById("stage");
      if (stage) stage.style.width = `${to}px`;
    }, width);
  /** The line is one row high, and nothing on it is cut or past its end. */
  const fits = (page: Page) =>
    page.locator(".anwyn-crumbs-list").evaluate((list) => {
      const box = list.getBoundingClientRect();
      const shown = [...list.children].filter((el) => !(el as HTMLElement).inert);
      const rows = new Set(shown.map((el) => Math.round(el.getBoundingClientRect().top)));
      return (
        rows.size === 1 &&
        shown.every((el) => {
          const at = el.getBoundingClientRect();
          return at.left >= box.left - 1 && at.right <= box.right + 1;
        })
      );
    });

  for (const rtl of [false, true])
    it(`folds and unfolds with its room, on one line${rtl ? ", right to left" : ""}`, async () => {
      const { page, errors } = await open(700, { rtl });
      assert.equal(await showing(page), 5);
      for (const [width, count] of [
        [400, 3],
        [240, 2],
        [700, 5],
      ]) {
        await setWidth(page, width);
        await eventually(async () => (await showing(page)) === count, `${count} crumbs at ${width}`);
        await eventually(() => fits(page), `all inside at ${width}`);
      }
      assert.deepEqual(errors(), []);
      await page.close();
    });

  it("asks a flex row for its room back", async () => {
    const { page } = await open(700, { row: true });
    assert.equal(await showing(page), 5);
    await setWidth(page, 380);
    await eventually(async () => (await showing(page)) < 5, "folded beside the button");
    await setWidth(page, 700);
    await eventually(async () => (await showing(page)) === 5, "unfolded");
    await page.close();
  });

  it("cuts a long last crumb short before the first", async () => {
    const { page } = await open(320, { last: "The storm of 1953, and who slept where ".repeat(3) });
    const cut = (which: string) =>
      page
        .locator(`[data-anwyn-crumb="${which}"] .anwyn-crumbs-words`)
        .evaluate((el) => el.scrollWidth > el.clientWidth + 1);
    assert.equal(await cut("first"), false);
    assert.equal(await cut("last"), true);
    assert.ok(await fits(page));
    await page.close();
  });

  it("keeps its menu in a small window with large text", async () => {
    const { page } = await open(320);
    await page.setViewportSize({ width: 320, height: 640 });
    await page.addStyleTag({ content: ":root { font-size: 200% }" });
    await page.getByRole("button", { name: /more page/ }).click();
    const box = await page.getByRole("menu").boundingBox();
    assert.ok(box && box.x >= 0 && box.x + box.width <= 320, JSON.stringify(box));
    await page.close();
  });

  it("opens its menu by mouse and by key, and goes where a row says", async () => {
    const { page, errors } = await open(240);
    const dots = page.getByRole("button", { name: "3 more pages" });
    await dots.hover();
    await dots.click();
    const row = page.getByRole("menuitem", { name: "Winter stays" });
    await row.hover();
    await row.click();
    await eventually(async () => page.url().endsWith("#winter"), "followed the link");
    await dots.focus();
    await page.keyboard.press("Enter");
    await eventually(() => page.evaluate(() => document.activeElement?.textContent === "Guests"), "on the first row");
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await eventually(async () => page.url().endsWith("#january"), "followed the last");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Escape");
    await eventually(() => dots.evaluate((el) => document.activeElement === el), "back on the dots");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("stays open while something else scrolls, and closes when the page does", async () => {
    const { page, errors } = await open(240);
    await page.evaluate(() => {
      const box = document.createElement("div");
      box.id = "elsewhere";
      box.style.cssText = "position: fixed; inset: auto 0 0 auto; width: 50px; height: 50px; overflow: auto";
      box.append(Object.assign(document.createElement("div"), { style: "height: 500px" }));
      document.body.append(box);
    });
    await page.getByRole("button", { name: "3 more pages" }).click();
    const list = page.getByRole("menu").first();
    await list.waitFor();
    await page.evaluate(() => document.querySelector("#elsewhere")?.scrollTo(0, 100));
    await pause(page, 300);
    assert.equal(await list.isVisible(), true);
    await page.evaluate(() => window.scrollBy(0, 40));
    await list.waitFor({ state: "hidden" });
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
