import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { framesDuring, launch, mount, openHarness, untilAsleep, watchErrors } from "./helpers";
import { startServer } from "./server";

const atRest = (page: Page) =>
  page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== "running"));

describe("bento and sortable in a real browser", () => {
  let browser: Browser;
  let server: Awaited<ReturnType<typeof startServer>>;
  before(async () => {
    server = await startServer();
    browser = await launch({ frameLimit: true });
  });
  after(async () => {
    await browser.close();
    await server.close();
  });

  it("bento: a card opens, turns round halfway, and gives the focus back", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "bento");
    const card = page.getByRole("button", { name: "Skye" });
    await card.click();
    await page.waitForTimeout(150);
    await page.keyboard.press("Escape"); // before it has finished opening
    await page.waitForFunction(() => !document.querySelector("dialog"));
    assert.equal(await card.evaluate((el) => el === document.activeElement), true);
    await card.click();
    await atRest(page);
    assert.equal(await page.getByRole("dialog", { name: "Skye" }).count(), 1);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("bento: a row grows for long words, never for a picture", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "bento");
    const heights = (): Promise<number[]> =>
      page.locator(".anwyn-bento-card").evaluateAll((cards) => cards.map((card) => (card as HTMLElement).offsetHeight));
    const before = await heights();
    await page.locator(".anwyn-bento-picture").evaluate((box) => {
      const picture = document.createElement("div");
      picture.style.height = "2000px";
      box.replaceChildren(picture);
    });
    assert.deepEqual(await heights(), before);
    const words = page.locator(".anwyn-bento-words").nth(1);
    await words.locator("h3").evaluate((title) => {
      title.textContent = "A very long way round the island ".repeat(12);
    });
    const spare = await words.evaluate(
      (el) => (el.parentElement?.getBoundingClientRect().bottom ?? 0) - el.getBoundingClientRect().bottom,
    );
    assert.ok(spare > -1, `cut by ${String(-spare)}px`);
    await page.close();
  });

  it("sortable: carries a row, glides it home and rests", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "sortable");
    const names = (): Promise<string[]> => page.getByRole("listitem").allTextContents(); // by role, so without the copy fading out
    const box = await page.getByRole("button", { name: "Move Skye", exact: true }).boundingBox();
    assert.ok(box);
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + box.height * 2.4, { steps: 6 });
    const held = await page.locator("[data-anwyn-held]").boundingBox();
    assert.ok(held && Math.abs(held.y + held.height / 2 - (y + box.height * 2.4)) < 2, "it stays under the hand");
    await page.mouse.up();
    assert.deepEqual(await names(), ["Khumbu", "Yosemite", "Skye"]);
    await atRest(page);
    await page.getByRole("button", { name: "Remove Khumbu" }).click();
    assert.deepEqual(await names(), ["Yosemite", "Skye"]);
    await page.getByRole("button", { name: "Undo" }).click();
    assert.deepEqual(await names(), ["Khumbu", "Yosemite", "Skye"]);
    await untilAsleep(page);
    assert.equal(await framesDuring(page, 300), 0);
    await page.waitForFunction(() => document.querySelectorAll(".anwyn-sortable-row").length === 3); // no copy left
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
