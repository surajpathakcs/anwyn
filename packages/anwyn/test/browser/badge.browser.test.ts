import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser } from "playwright-core";
import { engine, eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("badge in a real browser", () => {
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

  it("takes what follows along smoothly, and never moves the line", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "badge", {}, { width: 900 });
    const heights = () =>
      page.evaluate(() => [...document.querySelectorAll<HTMLElement>("[data-line]")].map((el) => el.offsetHeight));
    const [plain, badged] = await heights();
    assert.equal(badged, plain);
    // Every place the next word is drawn in, from the change until it rests.
    const places = await page.evaluate(async () => {
      const word = document.querySelector("[data-line] i");
      const next = [...document.querySelectorAll("button")].find((el) => el.textContent === "Next");
      const seen = [word?.getBoundingClientRect().left ?? 0];
      next?.click();
      const end = performance.now() + 900;
      while (performance.now() < end) {
        await new Promise(requestAnimationFrame);
        seen.push(word?.getBoundingClientRect().left ?? 0);
      }
      return seen;
    });
    const far = places[places.length - 1] - places[0];
    assert.ok(far > 50, "the words are longer");
    assert.ok(new Set(places).size > 4, "it goes there in steps");
    assert.ok(places.every((x, i) => i === 0 || x >= places[i - 1] - 0.5));
    assert.deepEqual(await heights(), [plain, badged]);
    await eventually(async () => (await page.locator(".anwyn-badge-was > *").count()) === 0, "the old words go");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("can be read while it changes ten times a second", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "badge");
    const seen = await page.evaluate(async () => {
      const next = [...document.querySelectorAll("button")].find((el) => el.textContent === "Next");
      const words = document.querySelector(".anwyn-badge-words");
      const all: number[] = [];
      const timer = setInterval(() => next?.click(), 100);
      const start = performance.now();
      while (performance.now() - start < 1200) {
        await new Promise(requestAnimationFrame);
        if (words && performance.now() - start > 300) all.push(Number(getComputedStyle(words).opacity));
      }
      clearInterval(timer);
      return all;
    });
    assert.ok(seen.length > 10 && seen.every((opacity) => opacity === 1));
    await page.close();
  });

  it("closes the gap of a chip before it goes, so nothing jumps", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "badge");
    const left = (chip: string) =>
      page
        .locator(".anwyn-badge", { hasText: chip })
        .evaluate((el) => el.getBoundingClientRect().left)
        .then(Math.round);
    const first = await left("Bath");
    const button = page.getByRole("button", { name: "Remove Bath" });
    await button.hover();
    await button.click();
    await eventually(async () => (await button.count()) === 0, "it goes");
    assert.equal(await left("Sea view"), first);
    await page.close();
  });

  it("goes by key, and the focus moves on", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "badge");
    await page.getByRole("button", { name: "Remove Sea view" }).focus();
    await page.keyboard.press("Backspace");
    await eventually(async () => (await page.locator(".anwyn-badge-remove").count()) === 2, "it goes");
    await page.keyboard.press("Delete");
    await eventually(async () => (await page.locator(".anwyn-badge-remove").count()) === 1, "the next one goes");
    assert.equal(
      await page.getByRole("button", { name: "Remove Bath" }).evaluate((el) => el === document.activeElement),
      true,
    );
    await page.close();
  });

  it("never lets a finger just under one cross take out the chip below", async () => {
    const page = await browser.newPage({ hasTouch: true, isMobile: engine !== "firefox" });
    await openHarness(page, server.url);
    await mount(page, "badge", {}, { width: 130 });
    const under = await page.getByRole("button", { name: "Remove Bath" }).evaluate((el) => {
      const { left, width, bottom } = el.getBoundingClientRect();
      const { height } = el.closest(".anwyn-badge")?.getBoundingClientRect() ?? { height: 0 };
      const hit = document.elementFromPoint(left + width / 2, bottom + height / 4);
      return hit?.closest(".anwyn-badge-remove")?.closest(".anwyn-badge")?.textContent ?? "";
    });
    assert.ok(["Bath", ""].includes(under), under);
    await page.close();
  });
});
