import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser } from "playwright-core";
import { engine, framesDuring, launch, mount, openHarness, untilAsleep, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("liquid in a real browser", () => {
  let browser: Browser;
  let server: Awaited<ReturnType<typeof startServer>>;
  before(async () => {
    server = await startServer();
    browser = await launch({ frameLimit: true }); // without it, frames pile up faster than software graphics can draw them
  });
  after(async () => {
    await browser.close();
    await server.close();
  });

  it("the hero draws the same words the page would, smears them, and goes back to sleep", async () => {
    const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "liquid", { text: "Slow\nwater", src: "$photo:1" }, { width: 360 });
    const hero = page.locator(".anwyn-liquid");
    await page.waitForSelector(".anwyn-liquid[data-liquid]");
    await untilAsleep(page, 40_000);
    // Where the ink is, as the canvas draws it and as the browser would.
    const drawn = await hero.screenshot();
    await hero.evaluate((el) => el.removeAttribute("data-liquid"));
    const plain = await hero.screenshot();
    await hero.evaluate((el) => el.setAttribute("data-liquid", ""));
    const apart = await page.evaluate(
      async (shots) => {
        const [a, b] = await Promise.all(
          shots.map(async (shot) => {
            const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${shot}`)).blob());
            const pen = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d");
            pen?.drawImage(bitmap, 0, 0);
            return pen?.getImageData(0, 0, bitmap.width, bitmap.height).data ?? [];
          }),
        );
        let off = 0;
        for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) > 90) off++;
        return off / (a.length / 4);
      },
      [drawn.toString("base64"), plain.toString("base64")],
    );
    assert.ok(apart < 0.01, `${(apart * 100).toFixed(2)}% of the picture is somewhere else`);

    const box = await hero.boundingBox();
    assert.ok(box);
    await page.mouse.move(box.x + 40, box.y + 80);
    await page.mouse.move(box.x + 300, box.y + 110, { steps: 6 });
    assert.ok((await framesDuring(page, 100)) > 0);
    assert.ok(!(await hero.screenshot()).equals(drawn));
    await untilAsleep(page, 40_000);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("the button lets its drop go and takes it back", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "liquid-button", { children: "Come on in" });
    const parts = (): Promise<number> =>
      page.locator(".anwyn-button-shape path").evaluate((el) => (el.getAttribute("d") ?? "").split("M").length - 1);
    await page.getByRole("button").hover();
    await page.waitForFunction(() => document.querySelector(".anwyn-button-shape path")?.getAttribute("d"));
    await untilAsleep(page);
    assert.equal(await parts(), 2);
    await page.mouse.move(0, 0);
    await page.waitForSelector(".anwyn-button-liquid:not([data-anwyn-flowing])");
    assert.equal(await parts(), 1);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  const chromiumOnly = engine === "chrome" ? false : "only Chromium can bend what is behind an element";
  it("the glass button cuts its lens to its own size", { skip: chromiumOnly }, async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "glass-button", { children: "Book a stay" });
    const lens = page.locator(".anwyn-button-lens feImage");
    await lens.waitFor({ state: "attached" });
    const button = page.getByRole("button");
    const width = await button.evaluate((el) => el.offsetWidth);
    assert.equal(await lens.getAttribute("width"), String(width));
    assert.match(await button.evaluate((el) => getComputedStyle(el, "::before").backdropFilter), /url\(/);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it(
    "the glass button is frosted where the browser can't bend",
    { skip: engine === "chrome" && "Chrome can" },
    async () => {
      const page = await browser.newPage();
      await openHarness(page, server.url);
      await mount(page, "glass-button", { children: "Book a stay" });
      const frost = await page.getByRole("button").evaluate((el) => {
        const style = getComputedStyle(el, "::before");
        return style.backdropFilter || style.getPropertyValue("-webkit-backdrop-filter");
      });
      assert.match(frost, /^blur\((?!1px)[\d.]+px\) saturate/);
      assert.equal(await page.locator(".anwyn-button-lens").count(), 0);
      await page.close();
    },
  );
});
