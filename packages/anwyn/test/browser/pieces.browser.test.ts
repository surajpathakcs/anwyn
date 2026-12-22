import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser } from "playwright-core";
import { framesDuring, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("existing pieces mount cleanly", () => {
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

  for (const name of ["rose", "holo-card", "reading-line"]) {
    it(`${name}: no errors, and nothing runs after unmount`, async () => {
      const page = await browser.newPage();
      const errors = watchErrors(page);
      await openHarness(page, server.url);
      await mount(page, name);
      await page.waitForTimeout(500);
      await page.evaluate(() => {
        window.__anwyn.unmount();
      });
      assert.equal(await framesDuring(page, 500), 0);
      assert.deepEqual(errors(), []);
      await page.close();
    });
  }
});
