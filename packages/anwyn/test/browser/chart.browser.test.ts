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

  it("keeps the label inside a narrow plot, however long the name", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "chart", { name: "Nights sold across every one of our island guesthouses" }, { width: 300 });
    const plot = page.getByRole("slider", { name: "Nights sold" });
    await plot.focus();
    for (const key of ["Home", "ArrowRight", "End"]) {
      await page.keyboard.press(key);
      await page.waitForTimeout(400); // the glide
      const [left, right] = await plot.evaluate((el) => {
        const outer = el.getBoundingClientRect();
        const inner = el.querySelector(".anwyn-chart-tip")?.getBoundingClientRect();
        return inner ? [inner.left - outer.left, outer.right - inner.right] : [-1, -1];
      });
      assert.ok((left ?? -1) > -1 && (right ?? -1) > -1, `${key}: ${String(left)}, ${String(right)}`);
    }
    await page.close();
  });
});
