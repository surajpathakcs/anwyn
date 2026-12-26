import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("pie in a real browser", () => {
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

  it("puts the numbers beside the ring, or under it where it's narrow", async () => {
    for (const [width, beside] of [
      [600, true],
      [280, false],
    ] as const) {
      const page = await browser.newPage();
      const errors = watchErrors(page);
      await openHarness(page, server.url);
      await mount(page, "pie", {}, { width });
      const ring = await page.locator(".anwyn-pie-round").boundingBox();
      const list = await page.locator(".anwyn-pie-list").boundingBox();
      assert.ok(ring && list);
      assert.equal(list.x >= ring.x + ring.width, beside);
      assert.equal(list.y >= ring.y + ring.height, !beside);
      assert.ok(await page.locator(".anwyn-pie").evaluate((el) => el.scrollWidth <= el.clientWidth));
      assert.deepEqual(errors(), []);
      await page.close();
    }
  });

  it("grows a part from where it was, and shows the one under the mouse", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "pie", {}, { width: 600 });
    const last = page.locator(".anwyn-pie-slice").nth(2);
    const was = await last.getAttribute("d");
    await page.getByRole("button", { name: "More from France" }).click();
    await eventually(async () => (await last.getAttribute("d")) !== was, "it moved");
    await page.getByRole("row", { name: /France/ }).hover();
    await eventually(
      async () => (await page.locator(".anwyn-pie-centre").textContent()) === "50%France",
      "the middle says so",
    );
    await page.close();
  });
});
