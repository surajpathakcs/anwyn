import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, startAtTop, watchErrors } from "./helpers";
import { startServer } from "./server";

const typed = (page: Page): Promise<string> =>
  page.evaluate(() => document.querySelector(".anwyn-terminal-hand > b")?.textContent ?? "");
const height = (page: Page): Promise<number> =>
  page.locator(".anwyn-terminal").evaluate((el) => el.getBoundingClientRect().height);

describe("a terminal in a real browser", () => {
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
  const open = async (props: Record<string, unknown> = {}, reducedMotion = false, width = 320): Promise<Page> => {
    const page = await browser.newPage();
    await openHarness(page, server.url, { reducedMotion });
    await startAtTop(page);
    await mount(page, "terminal", props, { width });
    return page;
  };

  it("types over its own text exactly, and is never a pixel taller than at the start", async () => {
    const page = await open();
    const errors = watchErrors(page);
    const start = await height(page);
    // Far enough to be on the second line.
    await eventually(async () => (await typed(page)).length > 40, "it's typing");
    const off = await page.evaluate(() => {
      const [under, over] = [".anwyn-terminal-typed > code", ".anwyn-terminal-hand > b"].map((at) => {
        const text = document.querySelector(at)?.firstChild;
        const range = document.createRange();
        if (!text) return null;
        range.setStart(text, 36);
        range.setEnd(text, 37);
        return range.getBoundingClientRect();
      });
      return under && over ? Math.hypot(under.x - over.x, under.y - over.y) : Infinity;
    });
    assert.ok(off < 0.5, `it was ${off}px off`);
    assert.equal(await height(page), start);
    await page.getByRole("button", { name: "Skip" }).click();
    await page.getByRole("button", { name: "Play again" }).waitFor();
    assert.equal(await height(page), start);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("takes a double click for one, and follows no link before it can be seen", async () => {
    const page = await open({ linked: true });
    await page.locator(".anwyn-terminal-bar > button").first().dblclick();
    await page.waitForTimeout(200);
    assert.equal(await page.getByRole("button", { name: "Skip" }).count(), 0);
    await page.waitForTimeout(600);
    await page.getByRole("button", { name: "Play again" }).click();
    const link = await page.locator(".anwyn-terminal-out > a").boundingBox();
    assert.ok(link);
    await page.mouse.click(link.x + 5, link.y + 5);
    await page.getByRole("button", { name: "Play again" }).waitFor();
    assert.equal(await page.evaluate(() => location.hash), "");
    await page.waitForTimeout(600);
    await page.mouse.click(link.x + 5, link.y + 5);
    await eventually(() => page.evaluate(() => location.hash === "#house"), "it went there");
    await page.close();
  });

  it("begins when it's seen, and waits when it isn't", async () => {
    const page = await open({ above: 1500 });
    await page.waitForTimeout(900);
    assert.equal(await typed(page), "");
    await page.evaluate(() => window.scrollTo(0, 1500));
    await eventually(async () => (await typed(page)).length > 3, "it's typing");
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(150);
    const at = await typed(page);
    await page.waitForTimeout(500);
    assert.equal(await typed(page), at);
    await page.close();
  });

  it("is all to be seen at once with reduced motion", async () => {
    const page = await open({}, true);
    const seen = await page
      .locator(".anwyn-terminal-line, .anwyn-terminal-out")
      .evaluateAll((all) => all.map((el) => getComputedStyle(el).opacity));
    assert.ok(seen.every((opacity) => opacity === "1"));
    await page.close();
  });
});
