import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Locator, Page } from "playwright-core";
import { engine, eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

type Given = [field: string, is: string, value: unknown];

describe("filters in a real browser", () => {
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

  const filters = (...all: Given[]): unknown[] =>
    all.map(([field, is, value], i) => ({ id: `${field}-${i + 1}`, field, is, value }));
  const ROOM: Given = ["room", "is", ["loft"]];
  const GUEST: Given = ["guest", "has", "mor"];

  async function open(
    props: Record<string, unknown> = {},
    { width = 900, touch = false } = {},
  ): Promise<{ page: Page; errors: () => string[] }> {
    const context = await browser.newContext({ viewport: { width, height: 700 }, hasTouch: touch, isMobile: touch });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "filters", props, { width: Math.min(width, 860) });
    return { page, errors };
  }
  const button = (page: Page, name: string): Locator => page.getByRole("button", { name, exact: true });
  const list = (page: Page): Locator => page.locator(".anwyn-filters-paper");
  const valueIs = (page: Page, ...wanted: Given[]): Promise<void> =>
    eventually(
      async () => (await page.locator("[data-value]").textContent()) === JSON.stringify(wanted),
      `the filters are ${JSON.stringify(wanted)}`,
    );
  const focusIs = (page: Page, wanted: string): Promise<void> =>
    eventually(
      () =>
        page.evaluate((text) => {
          const at = document.activeElement;
          return (at?.getAttribute("aria-label") ?? at?.textContent) === text;
        }, wanted),
      `the focus is on ${wanted}`,
    );
  const isOver = (page: Page): Promise<void> => list(page).waitFor({ state: "detached" });
  const typeOn = async (page: Page, keys: string[]): Promise<void> => {
    for (const key of keys) await page.keyboard.press(key);
  };

  it("finds a value by its name, and writes field, verb and value without closing in between", async () => {
    const { page, errors } = await open({ search: true });
    await button(page, "Add filter").focus();
    await page.keyboard.type("loft");
    await page.getByRole("option", { name: "Room is Loft" }).waitFor();
    await page.keyboard.press("Enter");
    await valueIs(page, ROOM);
    await focusIs(page, "Add filter");

    // The same room list goes on with the one there is.
    await page.keyboard.type("gar");
    await page.keyboard.press("Enter");
    await valueIs(page, ["room", "is", ["loft", "garden"]]);

    await page.keyboard.type("price");
    await typeOn(page, ["Enter", "ArrowDown", "ArrowDown", "Enter"]);
    await page.keyboard.type("120");
    await page.keyboard.press("Enter");
    await page.keyboard.type("80");
    await page.getByRole("option", { name: "Price is between £80 and £120" }).waitFor();
    await page.keyboard.press("Enter");
    await valueIs(page, ["room", "is", ["loft", "garden"]], ["price", "between", [80, 120]]);
    assert.equal(await page.locator("[data-found]").textContent(), "Morag");
    await isOver(page);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("opens each word by mouse, keeps the list while several are chosen, and gives the focus back", async () => {
    const { page } = await open({ value: filters(ROOM) });
    await button(page, "Loft").click();
    await page.getByRole("option", { name: "Bothy" }).click();
    await page.getByRole("option", { name: "Harbour" }).click();
    await valueIs(page, ["room", "is", ["loft", "bothy", "harbour"]]);
    await page.keyboard.press("Escape");
    await focusIs(page, "Loft, Bothy or Harbour");
    await isOver(page);
    // Tab goes on after the row, as if the list had never been there.
    await button(page, "Loft, Bothy or Harbour").click();
    await list(page).waitFor();
    await page.keyboard.press("Tab");
    await focusIs(page, "After");
    await isOver(page);
    await button(page, "is").click();
    await page.getByRole("option", { name: "is not" }).click();
    await valueIs(page, ["room", "not", ["loft", "bothy", "harbour"]]);
    // A press elsewhere closes it, and does what it's for.
    await button(page, "is not").click();
    await list(page).waitFor();
    await page.locator("[data-drop]").click();
    await valueIs(page);
    await isOver(page);
    await page.close();
  });

  it("takes the last filter with Backspace, never loses the focus, and undoes a clearing", async () => {
    const { page } = await open({ value: filters(ROOM, GUEST, ["paid", "is", null]) });
    await button(page, "Add filter").focus();
    await page.keyboard.press("Backspace");
    await page.locator("[data-anwyn-marked]").waitFor();
    await page.keyboard.press("Backspace");
    await valueIs(page, ROOM, GUEST);
    await focusIs(page, "Add filter");
    await typeOn(page, ["Home", "Delete"]);
    await valueIs(page, GUEST);
    await focusIs(page, "Guest");
    await page.keyboard.press("Control+z");
    await valueIs(page, ROOM, GUEST);
    // By the app itself, under the focus.
    await eventually(async () => (await page.locator(".anwyn-filters-past > *").count()) === 0, "nothing is leaving");
    await button(page, "Loft").focus();
    await page.evaluate(() => document.querySelector<HTMLElement>("[data-drop]")?.click());
    await focusIs(page, "mor");
    await page.keyboard.press("Delete");
    await focusIs(page, "Add filter");
    await page.close();

    const second = await open({ value: filters(ROOM, GUEST) });
    await button(second.page, "Clear").dblclick();
    await valueIs(second.page);
    // Safari gives a button that's pressed with the mouse no focus.
    if (engine === "webkit") await button(second.page, "Undo").focus();
    await focusIs(second.page, "Undo");
    await second.page.keyboard.press("Enter");
    await valueIs(second.page, ROOM, GUEST);
    await second.page.close();
  });

  it("stands up to answers that come late, fail, or never come", async () => {
    const { page, errors } = await open();
    const answer = async (query: string, labels: string[] | null): Promise<void> => {
      await page.waitForFunction((q) => q in window.__asked, query);
      await page.evaluate(
        ([q, all]) => window.__asked[q](all && all.map((label) => ({ value: label.toLowerCase(), label }))),
        [query, labels] as const,
      );
    };
    await button(page, "Add filter").click();
    await page.keyboard.type("Town");
    await page.keyboard.press("Enter");
    await list(page).getByText("Looking…").waitFor();
    await page.keyboard.type("o");
    await answer("o", ["Oban", "Oslo"]);
    await answer("", ["Bergen"]);
    await page.getByRole("option", { name: "Oslo" }).waitFor();
    assert.equal(await page.getByRole("option", { name: "Bergen" }).count(), 0);
    await page.keyboard.type("b");
    // What still fits is there meanwhile.
    await eventually(async () => (await page.getByRole("option").allTextContents()).join() === "Oban", "only Oban");
    await answer("ob", null);
    await list(page).getByText("That didn't work.").waitFor();
    await page.evaluate(() => (window.__asked = {}));
    await list(page).getByRole("button", { name: "Try again" }).click();
    await answer("ob", ["Oban"]);
    await page.getByRole("option", { name: "Oban" }).waitFor();
    await page.keyboard.press("Enter");
    await valueIs(page, ["town", "is", ["oban"]]);
    await button(page, "Oban").waitFor();
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("works with an app that refuses, is slow, or gives filters ids of its own", async () => {
    const refusing = await open({ app: "refuses", value: filters(ROOM) });
    await button(refusing.page, "Remove Room is Loft").focus();
    await refusing.page.keyboard.press("Enter");
    await valueIs(refusing.page, ROOM);
    await focusIs(refusing.page, "Remove Room is Loft");
    assert.equal(await refusing.page.locator(".anwyn-filters > [aria-live]").textContent(), "");
    await refusing.page.close();

    for (const app of ["slow", "renames"]) {
      const { page } = await open({ app });
      await button(page, "Add filter").click();
      await page.keyboard.type("Room");
      await typeOn(page, ["Enter", "Enter", "ArrowDown", "Enter", "ArrowDown", "Enter"]);
      await valueIs(page, ["room", "is", ["loft", "garden", "harbour"]]);
      assert.equal(await page.locator(".anwyn-filters-chip").count(), 1);
      await page.close();
    }
  });

  it("chooses days by keyboard, and Escape leaves a dialog around it open", async () => {
    const { page } = await open({
      isInDialog: true,
      value: filters(["arrives", "between", ["2027-01-08", "2027-01-20"]]),
    });
    await button(page, "Before").click();
    await page.locator(".anwyn-filters-word[data-anwyn-part=value]").click();
    await eventually(
      () =>
        page.evaluate(
          () =>
            document.activeElement?.matches(".anwyn-filters-day") === true &&
            document.activeElement.textContent === "20",
        ),
      "the focus is on the 20th",
    );
    await typeOn(page, ["PageDown", "Enter", "ArrowRight", "ArrowRight", "Enter"]);
    await valueIs(page, ["arrives", "between", ["2027-02-20", "2027-02-22"]]);
    await isOver(page);
    await button(page, "Arrives").click();
    await list(page).waitFor();
    await page.keyboard.press("Escape");
    await isOver(page);
    assert.equal(await page.getByRole("dialog", { name: "Bookings" }).isVisible(), true);
    await page.close();
  });

  it("takes a typed sentence, and draws only what's in view of two thousand rooms", async () => {
    const { page, errors } = await open({ isLong: true });
    await button(page, "Add filter").focus();
    await page.keyboard.type("price at most 80k");
    await page.getByRole("option", { name: "Price is at most £80,000" }).waitFor();
    await page.keyboard.press("Enter");
    await valueIs(page, ["price", "most", 80000]);
    await page.keyboard.type("room");
    await page.keyboard.press("Enter");
    const rows = list(page).getByRole("option");
    await eventually(async () => (await rows.count()) > 20, "the rooms are there");
    // Every row in view is drawn, wherever it's scrolled to and however it got there.
    const isWhole = (): Promise<boolean> =>
      page.evaluate(() => {
        const el = document.querySelector(".anwyn-filters-list");
        if (!el) return false;
        const box = el.getBoundingClientRect();
        const at = (y: number): boolean =>
          document.elementFromPoint(box.left + box.width / 2, y)?.closest('[role="option"]') !== null;
        return at(box.top + 14) && at(box.top + box.height / 2) && at(box.bottom - 14);
      });
    for (const share of [0.5, 1, 0.2, 0]) {
      await list(page)
        .locator(".anwyn-filters-list")
        .evaluate((el, by) => (el.scrollTop = el.scrollHeight * by), share);
      await eventually(isWhole, `the rows are drawn at ${share}`);
    }
    await page.keyboard.press("ArrowUp");
    await eventually(isWhole, "the rows are drawn at the end");
    await page.keyboard.press("Enter");
    await valueIs(page, ["price", "most", 80000], ["room", "is", ["r1999"]]);
    await page.keyboard.type("number 1200");
    await eventually(async () => (await rows.count()) === 1, "one room is found");
    assert.ok(await isWhole());
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("brings a new filter into view on a phone, from either side", async () => {
    for (const dir of ["ltr", "rtl"]) {
      const { page } = await open(
        { dir, value: filters(ROOM, GUEST, ["arrives", "is", "2027-01-08"]) },
        { width: 360, touch: true },
      );
      await button(page, "Add filter").tap();
      await page.getByRole("option", { name: "Paid" }).tap();
      await page.getByRole("option", { name: "is yes" }).tap();
      await isOver(page);
      const isClear = (): Promise<boolean> =>
        page.evaluate(() => {
          const chip = [...document.querySelectorAll(".anwyn-filters-row > .anwyn-filters-chip")].at(-1);
          const [own, add] = [chip, document.querySelector(".anwyn-filters-add")].map((el) =>
            el?.getBoundingClientRect(),
          );
          if (!own || !add) return false;
          const isApart = own.right <= add.left + 1 || own.left >= add.right - 1;
          return isApart && own.left >= 0 && own.right <= window.innerWidth;
        });
      await eventually(isClear, `the new filter is in view, ${dir}`);
      await page.close();
    }
  });

  it("goes sideways on a phone, with a sheet from below", async () => {
    const { page, errors } = await open(
      { value: filters(ROOM, GUEST, ["price", "least", 80]) },
      { width: 360, touch: true },
    );
    const add = button(page, "Add filter");
    const box = await add.boundingBox();
    assert.ok(box && box.x + box.width <= 360 && box.height >= 44);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), 0);
    await add.tap();
    await page.getByRole("option", { name: "Room" }).tap();
    await page.getByRole("option", { name: "Bothy" }).tap();
    await page.getByRole("button", { name: "Done" }).tap();
    await isOver(page);
    await valueIs(page, ["room", "is", ["loft", "bothy"]], GUEST, ["price", "least", 80]);
    // A press beside the sheet only closes it.
    await add.tap();
    await list(page).waitFor();
    await page.touchscreen.tap(20, 20);
    await isOver(page);
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
