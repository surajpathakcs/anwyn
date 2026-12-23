import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const night = (page: Page, phase: string | null): Promise<unknown> =>
  page.waitForFunction((want) => document.documentElement.getAttribute("data-anwyn-night") === want, phase);

describe("the theme switch in a real browser", () => {
  let browser: Browser;
  let server: Awaited<ReturnType<typeof startServer>>;
  before(async () => {
    server = await startServer();
    browser = await launch({ frameLimit: true }); // view transitions don't advance without it
  });
  after(async () => {
    await browser.close();
    await server.close();
  });

  it("night falls and lifts, by mouse and by keyboard, and leaves nothing on the page", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "theme-switch");
    const knob = page.getByRole("switch", { name: "Dark mode" });
    await knob.hover();
    await knob.click();
    await night(page, "falls");
    await night(page, null);
    assert.equal(await knob.getAttribute("aria-checked"), "true");
    await knob.press("Space");
    await night(page, "lifts");
    await night(page, null);
    assert.equal(await knob.getAttribute("aria-checked"), "false");
    assert.equal(await page.evaluate(() => document.documentElement.getAttribute("style") ?? ""), "");
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
