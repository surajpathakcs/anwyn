import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, fling, launch, mount, openHarness, untilAsleep, untilThrown, watchErrors } from "./helpers";
import { startServer } from "./server";

const slide = (page: Page, n: number) => page.getByRole("group", { name: `${n} of 6` });
const button = (page: Page, name: string) => page.getByRole("button", { name });

/** How far the slide's middle is from the rail's. */
const off = (page: Page, n: number): Promise<number> =>
  slide(page, n).evaluate((el) => {
    const a = el.getBoundingClientRect();
    const b = (el.parentElement ?? el).getBoundingClientRect();
    return Math.abs(a.left + a.width / 2 - b.left - b.width / 2);
  });

const resting = (page: Page) => page.locator('.anwyn-carousel[data-anwyn-state="idle"]').waitFor();

describe("carousel in a real browser", () => {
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

  it("is thrown by the mouse, settles on a slide further on and does not follow its link", async () => {
    let errors = (): string[] => [];
    const page = await untilThrown(async () => {
      const page = await browser.newPage();
      errors = watchErrors(page);
      await openHarness(page, server.url);
      await mount(page, "carousel");
      const box = await slide(page, 1).boundingBox();
      assert.ok(box);
      return { page, thrown: await fling(page, { x: box.x + 300, y: box.y + 100 }, -120) };
    });
    await resting(page);
    await untilAsleep(page);
    // The faster the machine, the harder the throw and the further it goes.
    const at = Number(await page.locator("output").textContent()) + 1;
    assert.ok(at > 1);
    await eventually(async () => (await off(page, at)) < 1.5 || at === 6, "a slide in place");
    assert.equal(await page.evaluate(() => location.hash), "");
    await eventually(async () => (await slide(page, 1).getAttribute("inert")) === "", "the first slide out of reach");
    assert.equal(await slide(page, at).getAttribute("inert"), null);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("goes by the arrows and the marks, and stays at an end", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "carousel");
    await button(page, "Previous").hover();
    await button(page, "Previous").click({ force: true });
    assert.equal(await page.locator("output").textContent(), "0");
    await button(page, "Next").hover();
    await button(page, "Next").click();
    await button(page, "Next").click();
    await resting(page);
    assert.ok((await off(page, 3)) < 1.5);
    await button(page, "6 of 6").hover();
    await button(page, "6 of 6").click();
    await resting(page);
    assert.ok((await off(page, 6)) < 1.5);
    assert.equal(await button(page, "Next").getAttribute("aria-disabled"), "true");
    await page.close();
  });

  it("scrolls by the keyboard", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "carousel");
    await page.locator(".anwyn-carousel-rail").focus();
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(() => document.querySelector("output")?.textContent === "1");
    await button(page, "Previous").focus();
    await page.keyboard.press("Enter");
    await resting(page);
    assert.ok((await off(page, 1)) < 1.5);
    await page.close();
  });
});
