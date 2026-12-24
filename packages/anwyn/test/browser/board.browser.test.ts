import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const inColumn = (page: Page, id: string): Promise<(string | null)[]> =>
  page
    .locator(`[data-column="${id}"] > .anwyn-board-card`)
    .evaluateAll((cards) => cards.map((card) => card.getAttribute("data-key")));
const inTheAir = (page: Page): Promise<number> => page.locator(".anwyn-board-layer > *").count();

/** Takes a card by its title and carries it to a point, without letting go. */
async function carry(page: Page, name: string, to: { x: number; y: number }): Promise<void> {
  const title = page.locator(`.anwyn-board-list [data-key="${name}"] p`);
  await title.hover();
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
}

describe("board in a real browser", () => {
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

  const open = async (): Promise<{ page: Page; errors: () => string[] }> => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "board", {}, { width: 640 });
    return { page, errors };
  };

  it("carries a card to another column with the mouse", async () => {
    const { page, errors } = await open();
    const beds = await page.locator('[data-key="Beds"]').boundingBox();
    assert.ok(beds);
    await carry(page, "Gate", { x: beds.x + beds.width / 2, y: beds.y + beds.height + 20 });
    assert.equal(await inTheAir(page), 1);
    await page.mouse.up();
    assert.deepEqual(await inColumn(page, "todo"), ["Gutter"]);
    assert.deepEqual(await inColumn(page, "doing"), ["Beds", "Gate"]);
    await eventually(async () => (await inTheAir(page)) === 0, "the card landed");
    assert.equal(await page.locator("[data-anwyn-flying]").count(), 0);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("leaves a click inside a card a click", async () => {
    const { page } = await open();
    const button = page.getByRole("button", { name: "Note Gate" });
    await button.hover();
    await button.click();
    assert.equal(await page.locator("output").textContent(), "1");
    assert.equal(await inTheAir(page), 0);
    await page.close();
  });

  it("goes home on escape", async () => {
    const { page, errors } = await open();
    const beds = await page.locator('[data-key="Beds"]').boundingBox();
    assert.ok(beds);
    await carry(page, "Gate", { x: beds.x + beds.width / 2, y: beds.y + 10 });
    await page.keyboard.press("Escape");
    await page.mouse.up();
    assert.deepEqual(await inColumn(page, "todo"), ["Gate", "Gutter"]);
    await eventually(async () => (await inTheAir(page)) === 0, "the card landed");
    assert.equal(await page.locator("[data-anwyn-carrying]").count(), 0);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("opens a card on a press, and not after carrying it", async () => {
    const { page } = await open();
    const opened = page.getByTestId("opened");
    const title = page.locator('.anwyn-board-list [data-key="Gutter"] p');
    await title.scrollIntoViewIfNeeded();
    const box = await title.boundingBox();
    assert.ok(box);
    await carry(page, "Gutter", { x: box.x + 30, y: box.y + 4 });
    await page.mouse.up();
    await eventually(async () => (await inTheAir(page)) === 0, "the card landed");
    assert.equal(await opened.textContent(), "");
    await title.click();
    assert.equal(await opened.textContent(), "Gutter");
    await page.close();
  });

  it("writes cards at the foot of a column", async () => {
    const { page, errors } = await open();
    const add = page.getByRole("button", { name: "Add to To do" });
    await add.scrollIntoViewIfNeeded();
    await add.click();
    await page.keyboard.type("Slates");
    await page.keyboard.press("Shift+Enter");
    await page.keyboard.type("for the shed");
    await page.keyboard.press("Enter");
    await page.keyboard.type("Wood");
    await page.keyboard.press("Enter");
    assert.deepEqual(await inColumn(page, "todo"), ["Gate", "Gutter", "Slates\nfor the shed", "Wood"]);
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("textarea").count(), 0);
    assert.ok(await add.evaluate((button) => button === document.activeElement));
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
