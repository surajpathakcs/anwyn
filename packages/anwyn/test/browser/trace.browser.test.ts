import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("trace in a real browser", () => {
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

  const open = async (props: Record<string, unknown> = {}, reducedMotion = false) => {
    const page = await browser.newPage({ viewport: { width: 700, height: 600 } });
    const errors = watchErrors(page);
    await openHarness(page, server.url, { reducedMotion });
    await mount(page, "trace", props);
    return { page, errors };
  };
  const goOn = (page: Page): Promise<void> => page.getByRole("button", { name: "Go on" }).click();
  const top = (page: Page): Promise<number | undefined> =>
    page
      .getByText("What follows")
      .boundingBox()
      .then((box) => box?.y);

  it("rolls from step to step without moving what's under it", async () => {
    const { page, errors } = await open();
    const start = await top(page);
    await page.locator(".anwyn-trace-now", { hasText: "4 s" }).waitFor();
    await goOn(page);
    await page.locator(".anwyn-trace-now:not([data-anwyn-leaving])", { hasText: "Reading the ferry" }).waitFor();
    await eventually(async () => (await page.locator(".anwyn-trace-now").count()) === 1, "the old title has gone");
    assert.equal(await top(page), start);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("opens to ask, is answered by key, and says when that is lost", async () => {
    const { page, errors } = await open();
    await goOn(page);
    await goOn(page);
    const line = page.locator(".anwyn-trace-line");
    await page.getByRole("button", { name: "Allow" }).waitFor();
    await line.focus();
    await page.keyboard.press("Tab"); // what it's given
    await page.keyboard.press("Enter");
    await page.getByText("nights", { exact: true }).waitFor();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await page.getByText("didn’t get through").waitFor();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Enter");
    await page.getByText("Allowed", { exact: true }).waitFor();
    assert.equal(await line.evaluate((el) => el === document.activeElement), true);
    await goOn(page);
    await page.locator(".anwyn-trace-now", { hasText: "3 steps" }).waitFor();
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("stays inside 280 px right to left, and is still with reduced motion", async () => {
    const { page } = await open({ width: 280, dir: "rtl" }, true);
    await goOn(page);
    await goOn(page);
    await page.getByRole("button", { name: "Allow" }).waitFor();
    assert.equal(
      await page.evaluate(() => {
        const root = document.querySelector(".anwyn-trace");
        return root !== null && root.scrollWidth <= root.clientWidth && root.clientWidth === 280;
      }),
      true,
    );
    assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
    await page.close();
  });

  it("takes no press that was on its way when the question changed, and asks again when unheard", async () => {
    const page = await browser.newPage({ viewport: { width: 390, height: 700 } });
    const errors = watchErrors(page);
    await page.clock.install();
    await openHarness(page, server.url);
    await mount(page, "trace", { silent: true, width: 320 });
    await goOn(page);
    await goOn(page);
    const allow = page.getByRole("button", { name: "Allow" });
    await allow.waitFor();
    await page.getByRole("button", { name: "Change it" }).click();
    await allow.click();
    assert.equal(await allow.getAttribute("aria-disabled"), null);
    await page.waitForTimeout(450);
    await allow.click();
    assert.equal(await allow.getAttribute("aria-disabled"), "true");
    await page.clock.fastForward(8100);
    await page.getByText("Still sending").waitFor();
    assert.equal(await allow.getAttribute("aria-disabled"), null);
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
