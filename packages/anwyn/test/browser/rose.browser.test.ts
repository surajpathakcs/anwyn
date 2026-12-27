import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser } from "playwright-core";
import { framesDuring, launch, mount, openHarness, pause, screenshotBytes, untilAsleep, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("rose in a real browser", () => {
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

  it("draws, runs while in view, sleeps offscreen and after unmount", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "rose");
    await pause(page, 1500);
    assert.ok((await screenshotBytes(page, "#stage canvas")) > 8000);
    assert.ok((await framesDuring(page, 500)) > 0); // that it runs; how fast is up to the machine
    await page.evaluate(() => window.scrollTo(0, 0));
    await untilAsleep(page);
    assert.equal(await framesDuring(page, 500), 0);
    await page.evaluate(() => {
      window.__anwyn.unmount();
    });
    assert.equal(await framesDuring(page, 500), 0);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("with reduced motion draws one still frame and runs nothing", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url, { reducedMotion: true });
    await mount(page, "rose");
    await pause(page, 1000);
    await untilAsleep(page);
    assert.equal(await framesDuring(page, 1000), 0);
    assert.ok((await screenshotBytes(page, "#stage canvas")) > 8000);
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
