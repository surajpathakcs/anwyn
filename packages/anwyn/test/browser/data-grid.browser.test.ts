import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { engine, eventually, launch, mount, openHarness, untilAsleep, watchErrors } from "./helpers";
import { startServer } from "./server";

const cell = (page: Page, row: number, col: number) => page.locator(`[data-row="${row}"] > [data-col="${col}"]`);
const shows = (page: Page, row: number, col: number) => cell(page, row, col).locator(".anwyn-grid-text").textContent();
const acts = (page: Page) => page.getByTestId("acts").textContent();
const picked = (page: Page) => page.locator('[data-col][aria-selected="true"]').count();
/** Where the keys are, as "row,col". */
const at = (page: Page) =>
  page.evaluate(() => {
    const own = document.activeElement?.closest<HTMLElement>("[data-col]");
    return own ? `${own.parentElement?.dataset.row},${own.dataset.col}` : (document.activeElement?.tagName ?? "");
  });
async function middle(page: Page, row: number, col: number): Promise<{ x: number; y: number }> {
  const box = await cell(page, row, col).boundingBox();
  assert.ok(box, `cell ${row},${col} is drawn`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

describe("data grid in a real browser", () => {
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

  const open = async (props: object = {}, touch = false): Promise<{ page: Page; errors: () => string[] }> => {
    const context = await browser.newContext({
      viewport: { width: 900, height: 800 },
      ...(touch ? { hasTouch: true, isMobile: engine !== "firefox" } : {}),
      ...(engine === "chrome" ? { permissions: ["clipboard-read", "clipboard-write"] } : {}),
    });
    const page = await context.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "data-grid", { ...props }, { width: touch ? 380 : 700 });
    return { page, errors };
  };

  it("types, goes on, and copies and pastes through the real clipboard", async () => {
    const { page, errors } = await open();
    await cell(page, 0, 1).click();
    await page.keyboard.type("12.5");
    await page.keyboard.press("Tab");
    await page.keyboard.type("7");
    await page.keyboard.press("Enter");
    assert.equal(await acts(page), "Room 0.m0=12.5 | Room 0.m1=7");
    assert.equal(await at(page), "1,1");

    await cell(page, 0, 1).click();
    await cell(page, 0, 2).click({ modifiers: ["Shift"] });
    await page.keyboard.press("ControlOrMeta+c");
    await cell(page, 3, 2).click();
    await cell(page, 4, 3).click({ modifiers: ["Shift"] });
    await page.keyboard.press("ControlOrMeta+v");
    await eventually(async () => (await shows(page, 4, 3)) === "7", "it was pasted twice over");
    assert.deepEqual([await shows(page, 3, 2), await shows(page, 4, 2)], ["12.5", "12.5"]);
    await page.keyboard.press("ControlOrMeta+z");
    assert.equal(await shows(page, 4, 3), "52");
    assert.deepEqual(errors(), []);
    await page.context().close();
  });

  it("selects by a drag that scrolls past the edge, and fills a series by the corner", async () => {
    const { page, errors } = await open({ rows: 200 });
    const from = await middle(page, 0, 1);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x, from.y + 500, { steps: 5 });
    await eventually(async () => (await page.locator('[data-row="40"]').count()) === 1, "it scrolled");
    await page.mouse.up();
    await untilAsleep(page);

    await page.keyboard.press("ControlOrMeta+Home");
    await cell(page, 0, 1).click();
    for (const text of ["5", "7"]) {
      await page.keyboard.type(text);
      await page.keyboard.press("Enter");
    }
    await cell(page, 0, 1).click();
    await cell(page, 1, 1).click({ modifiers: ["Shift"] });
    const handle = await page.locator('[data-handle="fill"]').boundingBox();
    assert.ok(handle);
    await page.mouse.move(handle.x + 4, handle.y + 4);
    await page.mouse.down();
    const to = await middle(page, 4, 1);
    await page.mouse.move(to.x, to.y, { steps: 5 });
    await page.mouse.up();
    // 5 and 7 go on by twos.
    assert.match((await acts(page)) ?? "", /Room 2\.m0=9 Room 3\.m0=11 Room 4\.m0=13$/);
    assert.equal(await picked(page), 5);
    assert.deepEqual(errors(), []);
    await page.context().close();
  });

  it("fills from the same row when another comes on top meanwhile", async () => {
    const { page } = await open();
    await cell(page, 2, 1).click();
    const handle = await page.locator('[data-handle="fill"]').boundingBox();
    assert.ok(handle);
    await page.mouse.move(handle.x + 4, handle.y + 4);
    await page.mouse.down();
    const to = await middle(page, 4, 1);
    await page.mouse.move(to.x, to.y, { steps: 3 });
    await page.getByRole("button", { name: "A row on top" }).dispatchEvent("click");
    await eventually(async () => (await shows(page, 0, 0)) === "New 20", "a row came on top");
    await page.mouse.up();
    // What was marked is what's filled, though it has moved down.
    assert.equal(await acts(page), "Room 3.m0=30 Room 4.m0=30");
    await page.context().close();
  });

  it("asks before the page is left while a save is on its way", async () => {
    const { page } = await open({ refuse: true });
    const asked: string[] = [];
    page.on("dialog", (dialog) => {
      asked.push(dialog.type());
      void dialog.accept();
    });
    await cell(page, 0, 1).click();
    await page.keyboard.type("5");
    await page.goto("about:blank");
    assert.deepEqual(asked, ["beforeunload"]);
    await page.context().close();
  });

  it("draws only what's in view of 50,000 rows, and keeps the keys when their row is far away", async () => {
    const { page, errors } = await open({ rows: 50_000 });
    await cell(page, 2, 1).click();
    await page.locator(".anwyn-grid-scroll").evaluate((el) => el.scrollTo(0, 900_000));
    await eventually(async () => (await page.locator('[data-row="2"]').count()) === 1, "its row is still there");
    assert.ok((await page.locator("[data-row]").count()) < 45);
    assert.equal(await at(page), "2,1");
    await page.keyboard.type("5");
    await page.keyboard.press("Enter");
    assert.equal(await acts(page), "Room 2.m0=5");
    await eventually(async () => (await cell(page, 3, 1).boundingBox()) !== null, "it came back into view");
    await page.keyboard.press("ControlOrMeta+End");
    assert.equal(await at(page), "49999,8");
    await page.getByRole("button", { name: "A row on top" }).click();
    await cell(page, 50_000, 8).waitFor();
    assert.deepEqual(errors(), []);
    await page.context().close();
  });

  it("puts a refused change back, says why, and tries again", async () => {
    const { page, errors } = await open({ refuse: true });
    await cell(page, 0, 1).click();
    await page.keyboard.type("5");
    await page.keyboard.press("Enter");
    await page.getByText("1 cell refused").waitFor();
    assert.equal(await shows(page, 0, 1), "10");
    await page.getByRole("button", { name: "Show" }).click();
    assert.equal(await at(page), "0,1");
    await page.getByText("Try again").click();
    await eventually(async () => (await acts(page)) === "Room 0.m0=5 | Room 0.m0=5", "it was sent again");
    assert.equal(await at(page), "0,1");
    assert.deepEqual(errors(), []);
    await page.context().close();
  });

  it("goes the other way right to left", async () => {
    const { page } = await open({ dir: "rtl" });
    await cell(page, 0, 1).click();
    await page.keyboard.press("ArrowLeft");
    assert.equal(await at(page), "0,2");
    const [pinned, next] = [await middle(page, 0, 0), await middle(page, 0, 1)];
    assert.ok(pinned.x > next.x);
    await page.keyboard.press("End");
    assert.ok((await middle(page, 0, 0)).x === pinned.x);
    await page.context().close();
  });

  it("scrolls, selects and stretches by finger, and opens on a second tap", async () => {
    if (engine !== "chrome") return;
    const { page, errors } = await open({}, true);
    await cell(page, 1, 1).tap();
    assert.equal(await at(page), "1,1");
    const mode = () => page.evaluate(() => (document.activeElement as HTMLTextAreaElement).inputMode);
    assert.equal(await mode(), "none");
    const grip = await page.locator('[data-handle="end"]').boundingBox();
    assert.ok(grip);
    const to = await middle(page, 3, 2);
    const touch = await page.context().newCDPSession(page);
    const send = (type: string, points: object[]) =>
      touch.send("Input.dispatchTouchEvent", { type: type as "touchStart", touchPoints: points as [] });
    await send("touchStart", [{ x: grip.x + 22, y: grip.y + 22 }]);
    for (let i = 1; i <= 6; i++)
      await send("touchMove", [
        { x: grip.x + 22 + ((to.x - grip.x - 22) * i) / 6, y: grip.y + 22 + ((to.y - grip.y - 22) * i) / 6 },
      ]);
    await send("touchEnd", []);
    assert.equal(await picked(page), 6);
    await cell(page, 1, 1).tap();
    await cell(page, 1, 1).tap();
    assert.equal(await mode(), "numeric", "keys with a minus among them");
    await page.keyboard.type("1");
    await page.keyboard.press("Enter");
    assert.equal(await acts(page), "Room 1.m0=201");
    assert.deepEqual(errors(), []);
    await page.context().close();
  });
});
