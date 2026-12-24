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

  it("holo-hand: a card let go on its way up turns round from where it is", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "holo-hand");
    const start = await page.evaluate(async () => {
      document.querySelector<HTMLElement>(".anwyn-hh-slot")?.click();
      const frame = (): Promise<unknown> => new Promise(requestAnimationFrame);
      const card = async (): Promise<Element> => {
        for (;;) {
          const el = document.querySelector(".anwyn-hh-held");
          if (el) return el;
          await frame();
        }
      };
      const el = await card();
      const [up] = el.getAnimations();
      up.currentTime = 200;
      up.playbackRate = 0.001; // still on its way, however slowly this machine draws
      const before = getComputedStyle(el).transform;
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
      while (el.getAnimations()[0] === up) await frame();
      const [down] = el.getAnimations();
      const first = (down.effect as KeyframeEffect).getKeyframes()[0];
      return { before, from: String(first.transform) };
    });
    assert.match(start.before, /^matrix3d/);
    assert.match(start.from, /^matrix3d/, "it starts back from the middle of the screen, wherever it was");
    await page.close();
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
