import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, framesDuring, launch, mount, openHarness, pause, untilAsleep, watchErrors } from "./helpers";
import { startServer } from "./server";

const words = (page: Page, which: "first" | "last"): Promise<number> =>
  page.evaluate((w) => {
    const all = document.querySelectorAll(".anwyn-lit-w");
    return Number(getComputedStyle(all[w === "first" ? 0 : all.length - 1]).opacity);
  }, which);
const scrollTo = (page: Page, edge: "top" | "bottom", fraction: number): Promise<void> =>
  page.evaluate(
    ([e, f]) => {
      const r = document.querySelector(".anwyn-lit")?.getBoundingClientRect();
      if (!r) return;
      window.scrollTo(0, window.scrollY + (e === "top" ? r.top : r.bottom) - (f as number) * window.innerHeight);
    },
    [edge, fraction] as const,
  );

describe("lit text in a real browser", () => {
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

  it("lights with the scroll and dims back", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "lit-text", undefined, { scrollIntoView: false });
    const dim = async (): Promise<boolean> => Math.abs((await words(page, "first")) - 0.16) < 0.02;
    await scrollTo(page, "top", 0.85);
    await eventually(dim, "it's dim");
    await scrollTo(page, "top", 0.65);
    await eventually(
      () =>
        page.evaluate(() =>
          Array.from(document.querySelectorAll(".anwyn-lit-w")).some((w) => {
            const opacity = Number(getComputedStyle(w).opacity);
            return opacity > 0.2 && opacity < 0.99;
          }),
        ),
      "it's partly lit",
    );
    await scrollTo(page, "bottom", 0.45);
    await eventually(async () => (await words(page, "last")) === 1, "it's all lit");
    await scrollTo(page, "top", 0.85);
    await eventually(dim, "it's dim again");
    await untilAsleep(page);
    assert.equal(await framesDuring(page, 1000), 0);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("is fully lit with reduced motion", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url, { reducedMotion: true });
    await mount(page, "lit-text", undefined, { scrollIntoView: false });
    await pause(page, 300);
    assert.equal(await words(page, "first"), 1);
    assert.equal(await words(page, "last"), 1);
    await page.close();
  });

  it("uses the dark dim level", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url, { dark: true });
    await mount(page, "lit-text");
    const dim = await page.evaluate(() =>
      getComputedStyle(document.querySelector(".anwyn-lit") ?? document.body)
        .getPropertyValue("--anwyn-lit-dim")
        .trim(),
    );
    assert.equal(Number(dim), 0.22);
    await page.close();
  });
});
