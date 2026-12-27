import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, pause, startAtTop, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("frames in a real browser", () => {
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
  const open = async (props: Record<string, unknown> = {}, reducedMotion = false, width = 480): Promise<Page> => {
    const page = await browser.newPage();
    await openHarness(page, server.url, { reducedMotion });
    await startAtTop(page);
    await mount(page, "frames", props, { width });
    return page;
  };

  it("lays the page out at the device's own width and fills the screen with it, at any size", async () => {
    for (const width of [480, 170]) {
      const page = await open({}, false, width);
      const errors = watchErrors(page);
      const found = await page.evaluate(() =>
        Array.from(document.querySelectorAll(".anwyn-frames")).map((frame) => {
          const glass = frame.querySelector(".anwyn-frames-screen")?.getBoundingClientRect();
          const inside = frame.querySelector<HTMLElement>(".anwyn-frames-page");
          const drawn = inside?.getBoundingClientRect();
          if (!glass || !drawn || !inside) return null;
          return [
            inside.offsetWidth,
            Math.abs(glass.width - drawn.width) < 0.6,
            Math.abs(glass.height - drawn.height) < 0.6,
          ];
        }),
      );
      assert.deepEqual(found, [
        [390, true, true],
        [1280, true, true],
        [1180, true, true],
      ]);
      assert.deepEqual(errors(), []);
      await page.close();
    }
  });

  it("is alive: it can be pressed, also at an angle, and scrolled by key", async () => {
    const page = await open({ tilt: true });
    await page.getByRole("button", { name: "Pressed 0" }).first().click();
    await page.getByRole("button", { name: "Pressed 1" }).first().waitFor();
    const inside = page.locator(".anwyn-frames-inside").first();
    await eventually(async () => {
      // It takes the focus once it has been measured, and a key pressed before that goes to the page.
      await inside.focus();
      await page.keyboard.press("End");
      return inside.evaluate((el) => el.scrollTop > 1000);
    }, "it scrolled");
    await page.close();
  });

  it("keeps what a key has focused in view while the page is scrolled, and goes on when it leaves", async () => {
    const page = await open({ scroll: true });
    await page.evaluate(() => window.scrollTo(0, 700));
    const seen = (): Promise<boolean> =>
      page.evaluate(() => {
        const link = document.querySelector(".anwyn-frames-inside a")?.getBoundingClientRect();
        const glass = document.querySelector(".anwyn-frames-screen")?.getBoundingClientRect();
        return !!link && !!glass && link.top >= glass.top - 1 && link.bottom <= glass.bottom + 1;
      });
    // Mounting left the page further down, where the link shows: the frame has to be drawn again first.
    await eventually(async () => !(await seen()), "it's out of view");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), "Far down");
    await eventually(seen, "it's in view");
    await page.evaluate(() => window.scrollBy(0, 40));
    await pause(page, 200);
    assert.ok(await seen(), "it still is");
    await page.evaluate(() => {
      (document.activeElement as HTMLElement).blur();
      window.scrollTo(0, 0);
    });
    await eventually(async () => !(await seen()), "it goes with the page again");
    await page.close();
  });

  it("moves on in a box of the app's that scrolls", async () => {
    const page = await open({ scroll: true, box: true });
    const at = (): Promise<number> =>
      page.locator(".anwyn-frames-inside").evaluate((el) => el.scrollTop / (el.scrollHeight - el.clientHeight));
    for (const [to, share] of [
      [0, 0],
      [5000, 1],
      [0, 0],
    ]) {
      await page.locator("#box").evaluate((el, top) => el.scrollTo(0, top), to);
      await eventually(async () => Math.abs((await at()) - share) < 0.01, `it's at ${share}`);
    }
    await page.close();
  });

  it("moves on with the page, and leaves that to the visitor with reduced motion", async () => {
    const at = (page: Page): Promise<number> =>
      page
        .locator(".anwyn-frames-inside")
        .first()
        .evaluate((el) => el.scrollTop / (el.scrollHeight - el.clientHeight));
    const page = await open({ scroll: true });
    await page.evaluate(() => window.scrollTo(0, 0));
    await eventually(async () => (await at(page)) === 0, "it starts at its top");
    await page.evaluate(() => window.scrollTo(0, 800));
    await eventually(async () => (await at(page)) > 0.1 && (await at(page)) < 0.95, "it's on its way");
    await page.evaluate(() => window.scrollTo(0, 1500));
    await eventually(async () => (await at(page)) > 0.99, "it's at its end");
    await page.close();
    const calm = await open({ scroll: true }, true);
    await calm.evaluate(() => window.scrollTo(0, 1500));
    await pause(calm, 200);
    assert.equal(await at(calm), 0);
    assert.equal(await calm.locator(".anwyn-frames-inside").first().getAttribute("tabindex"), "0");
    await calm.close();
  });
});
