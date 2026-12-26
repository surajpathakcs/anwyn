import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const items = Array.from({ length: 8 }, (_, i) => ({
  id: String(i),
  year: String(2023 - Math.floor(i / 2)),
  title: `Entry ${i}`,
  text: "A few words about what happened, and where.",
  detail: "And a few more.",
}));

describe("timeline in a real browser", () => {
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

  const open = async (width: number): Promise<{ page: Page; errors: () => string[] }> => {
    const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "timeline", { items }, { width, scrollIntoView: false });
    return { page, errors };
  };
  const toEntry = (page: Page, index: number): Promise<void> =>
    page.evaluate((i) => {
      const entry = document.querySelectorAll(".anwyn-timeline-entry")[i];
      window.scrollBy(0, entry.getBoundingClientRect().top - window.innerHeight * 0.6 + 20);
    }, index);

  it("inks up to the reading point, and back", async () => {
    const { page, errors } = await open(720);
    await toEntry(page, 3);
    await page.waitForFunction(() => document.querySelectorAll("[data-inked]").length === 4);
    await toEntry(page, 1);
    await page.waitForFunction(() => document.querySelectorAll("[data-inked]").length === 2);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("keeps the entries clear of the year beside them when wide", async () => {
    const { page, errors } = await open(720);
    const clear = await page.evaluate(() => {
      const edge = (el: Element | null): number => el?.getBoundingClientRect().left ?? 0;
      return edge(document.querySelector(".anwyn-timeline-entry")) - edge(document.querySelector(".anwyn-timeline"));
    });
    assert.ok(clear >= 80, `they start ${clear} px in`);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("rolls the year beside you when wide", async () => {
    const { page } = await open(720);
    await page.evaluate(() => {
      const group = document.querySelectorAll(".anwyn-timeline-group")[2];
      window.scrollBy(0, group.getBoundingClientRect().top - 40);
    });
    await page.waitForFunction(() => {
      const shown = [...document.querySelectorAll(".anwyn-timeline-digit")].map((digit) => {
        const top = digit.getBoundingClientRect().top;
        const chars = [...(digit.firstElementChild?.children ?? [])];
        return chars.find((char) => Math.abs(char.getBoundingClientRect().top - top) < 1)?.textContent;
      });
      return shown.join("") === "2021";
    });
    await page.close();
  });

  it("opens a detail in place, and fits a narrow page", async () => {
    const { page, errors } = await open(320);
    const button = page.getByRole("button", { name: "More Entry 0" });
    await button.scrollIntoViewIfNeeded();
    const before = await button.boundingBox();
    await button.hover();
    await button.click();
    await page.waitForFunction(() => {
      const fold = document.querySelector<HTMLElement>(".anwyn-timeline-fold");
      return fold !== null && fold.offsetHeight > 20 && document.getAnimations().length === 0;
    });
    const after = await page.getByRole("button", { name: "Less Entry 0" }).boundingBox();
    assert.ok(Math.abs((after?.y ?? 0) - (before?.y ?? 0)) < 1);
    assert.equal(await page.locator(".anwyn-timeline").evaluate((el) => el.scrollWidth <= el.clientWidth), true);
    assert.equal(await page.locator(".anwyn-timeline-column").isVisible(), false);
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
