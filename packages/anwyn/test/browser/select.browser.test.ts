import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { framesDuring, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const button = (page: Page) => page.getByRole("combobox", { name: "Room" });
const row = (page: Page, name: string) => page.getByRole("option", { name });
const gone = (page: Page) => page.locator(".anwyn-select-pop").waitFor({ state: "detached" });

async function middleOf(target: ReturnType<typeof button>): Promise<{ x: number; y: number }> {
  const box = await target.boundingBox();
  assert.ok(box);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

describe("select in a real browser", () => {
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

  it("opens with the chosen words exactly over the button's, and chooses by a second click", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "select");
    await button(page).hover();
    await button(page).click();
    const label = ".anwyn-select-label";
    const under = await button(page).locator(label).boundingBox();
    const over = await row(page, "Room 3").locator(label).boundingBox();
    assert.ok(under && over);
    assert.ok(Math.abs(under.x - over.x) < 0.6 && Math.abs(under.y - over.y) < 0.6);
    const [mark, lit] = await Promise.all(
      [page.locator(".anwyn-select-mark"), row(page, "Room 3")].map((el) => el.boundingBox()),
    );
    assert.ok(mark && lit && Math.abs(mark.y - lit.y) < 0.6 && Math.abs(mark.height - lit.height) < 0.6);
    await row(page, "Room 5").hover();
    await row(page, "Room 5").click();
    await gone(page);
    assert.match((await button(page).textContent()) ?? "", /Room 5/);
    await page.getByRole("button", { name: "Book" }).click();
    assert.equal(await page.locator("output").textContent(), "5");
    assert.equal(await framesDuring(page, 300), 0);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("chooses in one gesture: press, drag to a row, let go", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "select");
    await button(page).hover();
    await page.mouse.down();
    await row(page, "Room 2").waitFor();
    const to = await middleOf(row(page, "Room 2"));
    await page.mouse.move(to.x, to.y, { steps: 6 });
    await page.mouse.up();
    await gone(page);
    assert.match((await button(page).textContent()) ?? "", /Room 2/);
    await page.close();
  });

  it("works by keys alone, and gives nothing up on Escape", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "select");
    await button(page).focus();
    await page.keyboard.press("Space");
    await page.keyboard.press("End");
    await page.keyboard.press("Escape");
    await gone(page);
    assert.match((await button(page).textContent()) ?? "", /Room 3/);
    await page.keyboard.press("Enter");
    // All at once: a slow machine leaves gaps between letters, and after a gap the list starts a new word.
    await Promise.all([..."room 6"].map((key) => page.keyboard.press(key)));
    await page.keyboard.press("Enter");
    await gone(page);
    assert.match((await button(page).textContent()) ?? "", /Room 6/);
    assert.equal(await button(page).evaluate((el) => el === document.activeElement), true);
    await page.close();
  });

  it("closes when the page scrolls", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "select");
    await button(page).hover();
    await button(page).click();
    await row(page, "Room 1").waitFor();
    await page.evaluate(() => window.scrollBy(0, 40));
    await gone(page);
    await page.close();
  });
});
