import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser } from "playwright-core";
import { launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("chart in a real browser", () => {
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

  it("shows the nearest value under the mouse, then follows the keys", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "chart", {}, { width: 500 });
    const plot = page.getByRole("slider", { name: "Nights sold" });
    await plot.hover({ position: { x: 480, y: 100 } });
    assert.equal(await plot.getAttribute("aria-valuetext"), "July: This year 90");
    await plot.click({ position: { x: 40, y: 100 } });
    await page.keyboard.press("ArrowRight");
    assert.equal(await plot.getAttribute("aria-valuetext"), "June: This year 62");
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
