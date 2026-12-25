import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, framesDuring, launch, mount, openHarness, untilAsleep, watchErrors } from "./helpers";
import { startServer } from "./server";

const level = (page: Page): Promise<number> =>
  page.locator(".anwyn-edge").evaluate((el) => Number(getComputedStyle(el, "::after").opacity));

describe("edge in a real browser", () => {
  let browser: Browser;
  let server: Awaited<ReturnType<typeof startServer>>;
  before(async () => {
    server = await startServer();
    // A light that never stops, drawn as fast as it can be, leaves the browser no time to answer.
    browser = await launch({ frameLimit: true });
  });
  after(async () => {
    await browser.close();
    await server.close();
  });

  it("lies exactly on the element, in its shape, and lets presses through", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "edge", { round: "4px 30px 12px 0px" });
    await eventually(async () => (await level(page)) > 0.9, "lit");
    const [light, card] = await page.evaluate(() => {
      const root = document.querySelector(".anwyn-edge");
      const el = document.querySelector("#card");
      if (!root || !el) return [];
      const [a, b] = [getComputedStyle(root, "::after"), getComputedStyle(el)];
      return [a, b].map((s) => [s.width, s.height, s.borderRadius]);
    });
    assert.deepEqual(light, card);
    await page.getByRole("button").click();
    assert.equal(await page.locator("#card").getAttribute("aria-busy"), "true");
    // Another size, and it follows.
    await page.locator("#card").evaluate((el) => (el.style.width = "200px"));
    await eventually(
      () => page.locator(".anwyn-edge").evaluate((el) => getComputedStyle(el, "::after").width === "200px"),
      "the new size",
    );
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("is lit while the work runs, settles when it's done, and sleeps", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "edge", { when: "busy" });
    await untilAsleep(page);
    assert.equal(await level(page), 0);
    await page.getByRole("button").click();
    await eventually(async () => (await level(page)) > 0.9, "lit");
    await page.getByRole("button").click();
    await eventually(async () => (await level(page)) === 0, "gone");
    await untilAsleep(page);
    await page.close();
  });

  it("costs nothing out of view, and goes once round", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "edge", {});
    await eventually(async () => (await level(page)) > 0.9, "lit");
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(200);
    assert.equal(await framesDuring(page, 300), 0);
    await mount(page, "edge", { when: "once", pace: 4 });
    await eventually(async () => (await level(page)) > 0.9, "lit");
    await eventually(async () => (await level(page)) === 0, "over", 20_000);
    await page.close();
  });

  it("goes when its element does, and follows new corners", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "edge", {});
    await eventually(async () => (await level(page)) > 0.9, "lit");
    const card = page.locator("#card");
    await card.evaluate((el) => (el.style.borderRadius = "0px"));
    await eventually(
      () => page.locator(".anwyn-edge").evaluate((el) => getComputedStyle(el, "::after").borderRadius === "0px"),
      "the new corners",
    );
    await card.evaluate((el) => (el.style.display = "none"));
    await eventually(async () => (await level(page)) === 0, "gone");
    await card.evaluate((el) => (el.style.display = ""));
    await eventually(async () => (await level(page)) > 0.9, "lit again");
    await card.evaluate((el) => el.remove());
    await eventually(async () => (await level(page)) === 0, "gone for good");
    await page.close();
  });

  it("doesn't make a phone's page scroll, in either direction of writing", async () => {
    const page = await browser.newPage({ viewport: { width: 390, height: 700 } });
    await openHarness(page, server.url);
    await mount(page, "edge", { w: "100%", pad: 0 });
    await eventually(async () => (await level(page)) > 0.9, "lit");
    for (const dir of ["ltr", "rtl"]) {
      await page.evaluate((to) => (document.documentElement.dir = to), dir);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390, dir);
    }
    await page.close();
  });

  it("has no light for work of a moment, and none that jumps when work begins again", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "edge", { when: "busy" });
    const { short, jump, closing } = await page.evaluate(async () => {
      const el = document.querySelector<HTMLElement>(".anwyn-edge");
      const work = (on: boolean): void => el?.firstElementChild?.setAttribute("aria-busy", String(on));
      const level = (): number => Number(el?.style.getPropertyValue("--anwyn-edge-level"));
      // How bright the whole edge is, evenly: most when the light has closed round it.
      const even = (): number => {
        const ring = el?.style.getPropertyValue("--anwyn-edge-ring") ?? "";
        return Number(/linear-gradient\(color-mix\(in srgb,.*?\) ([\d.]+)%,transparent/.exec(ring)?.[1]);
      };
      const until = async (done: () => boolean): Promise<void> => {
        for (const end = performance.now() + 15_000; !done() && performance.now() < end;)
          await new Promise(requestAnimationFrame);
      };
      let short = 0;
      work(true);
      setTimeout(work, 60, false);
      const over = performance.now() + 700;
      await until(() => {
        short = Math.max(short, level());
        return performance.now() > over;
      });
      work(true);
      await until(() => level() === 1);
      work(false);
      await until(() => even() > 45);
      const closing = even();
      work(true);
      for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
      return { short, closing, jump: Math.abs(closing - even()) };
    });
    assert.equal(short, 0);
    assert.ok(closing > 45, "it was closing");
    assert.ok(jump < 25, String(jump));
    await page.close();
  });

  it("follows the mouse, then the focus, and sleeps in between", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "edge", { kind: "pointer" });
    const ring = (): Promise<string> =>
      page.locator(".anwyn-edge").evaluate((el) => (el as HTMLElement).style.getPropertyValue("--anwyn-edge-ring"));
    const box = await page.locator("#card").boundingBox();
    assert.ok(box);
    await page.mouse.move(box.x + box.width / 2, box.y - 10);
    await untilAsleep(page);
    const top = await ring();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height + 10);
    await untilAsleep(page);
    assert.notEqual(await ring(), top);
    await page.mouse.move(box.x - 400, box.y - 400);
    await untilAsleep(page);
    const none = await ring();
    await page.keyboard.press("Tab");
    await untilAsleep(page);
    assert.notEqual(await ring(), none);
    await page.close();
  });
});
