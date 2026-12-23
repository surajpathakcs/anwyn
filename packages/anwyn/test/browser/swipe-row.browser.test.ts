import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { launch, mount, openHarness, untilAsleep, watchErrors } from "./helpers";
import { startServer } from "./server";

const row = (page: Page, name: string) => page.getByTestId(name);
const state = (page: Page, name: string) => row(page, name).getAttribute("data-anwyn-state");

/** Takes a row by its middle and pulls it sideways by a share of its width, resting before letting go. */
async function pull(page: Page, name: string, share: number): Promise<void> {
  await row(page, name).hover();
  const box = await row(page, name).boundingBox();
  assert.ok(box);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + box.width * share, y, { steps: 8 });
  await page.waitForTimeout(150); // a hand that stopped isn't throwing
  await page.mouse.up();
}

describe("swipe row in a real browser", () => {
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

  async function start(): Promise<Page> {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "swipe-row");
    return page;
  }

  it("settles open by a drag, and closes the other", async () => {
    const page = await start();
    const errors = watchErrors(page);
    await pull(page, "Ailsa", -0.3);
    await untilAsleep(page);
    assert.equal(await state(page, "Ailsa"), "open");
    const side = await row(page, "Ailsa").locator('[data-side="end"]').boundingBox();
    const word = await row(page, "Ailsa").locator('[data-side="end"] .anwyn-swipe-word').first().boundingBox();
    assert.ok(side && word && Math.abs(side.width - word.width * 2) < 1);
    await pull(page, "Morag", 0.25);
    await untilAsleep(page);
    assert.equal(await state(page, "Ailsa"), "closed");
    assert.equal(await state(page, "Morag"), "open");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("does the outermost action on a full swipe", async () => {
    const page = await start();
    await pull(page, "Morag", -0.75);
    await row(page, "Morag").waitFor({ state: "detached" });
    assert.equal(await page.locator("output").textContent(), "Deleted Morag");
    await page.close();
  });

  it("hears a pull that is off the row by its first move", async () => {
    const page = await start();
    await row(page, "Ailsa").hover();
    const box = await row(page, "Ailsa").boundingBox();
    assert.ok(box);
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + 30, y);
    await page.mouse.down();
    await page.mouse.move(box.x - 60, y);
    await page.waitForTimeout(150);
    await page.mouse.up();
    await untilAsleep(page);
    assert.equal(await state(page, "Ailsa"), "open");
    await page.close();
  });

  it("can be dragged by its button, which still opens and closes it", async () => {
    const page = await start();
    const more = row(page, "Ailsa").getByRole("button", { name: "More actions" });
    await row(page, "Ailsa").hover();
    const box = await more.boundingBox();
    assert.ok(box);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x - 60, box.y + box.height / 2, { steps: 6 });
    await page.mouse.up();
    await untilAsleep(page);
    assert.equal(await state(page, "Ailsa"), "open");
    await more.click();
    await untilAsleep(page);
    assert.equal(await state(page, "Ailsa"), "closed");
    await more.click();
    await untilAsleep(page);
    assert.equal(await state(page, "Ailsa"), "open");
    await page.close();
  });

  it("works by keys alone", async () => {
    const page = await start();
    const more = row(page, "Ailsa").getByRole("button", { name: "More actions" });
    await more.focus();
    await page.keyboard.press("Enter");
    await untilAsleep(page);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    assert.equal(await page.locator("output").textContent(), "Later Ailsa");
    assert.equal(await state(page, "Ailsa"), "closed");
    assert.equal(await more.evaluate((el) => el === document.activeElement), true);
    await page.close();
  });
});
