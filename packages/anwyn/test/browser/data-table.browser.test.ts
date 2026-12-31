import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Locator, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, pause, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("data table in a real browser", () => {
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

  async function open(
    props: Record<string, unknown> = {},
    { width = 900, touch = false, dark = false } = {},
  ): Promise<{ page: Page; box: Locator; done: () => Promise<void> }> {
    const context = await browser.newContext({ viewport: { width, height: 800 }, hasTouch: touch, isMobile: touch });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const errors = watchErrors(page);
    await openHarness(page, server.url, { dark });
    await mount(page, "data-table", props, { width: Math.min(width, 800) });
    await page
      .locator(props.failures ? ".anwyn-data-table-failed" : "tr[data-key]")
      .first()
      .waitFor();
    const done = async (): Promise<void> => {
      assert.deepEqual(errors(), []);
      await context.close();
    };
    return { page, box: page.locator(".anwyn-data-table-scroll"), done };
  }
  const drawn = (page: Page): Promise<number> => page.locator("tr[data-key]").count();

  it("draws only what's in view of a hundred thousand, in the same frame as the scroll", async () => {
    const { page, box, done } = await open();
    assert.ok((await drawn(page)) < 60);
    const empty = await box.evaluate(async (el) => {
      let count = 0;
      for (let i = 1; i <= 40; i++) {
        el.scrollTop = i * 100_000;
        await new Promise(requestAnimationFrame);
        const { left, top, height } = el.getBoundingClientRect();
        if (!document.elementFromPoint(left + 40, top + height / 2)?.closest("tr[data-key]")) count++;
      }
      el.scrollTop = el.scrollHeight;
      return count;
    });
    // The first frame may come before the scroll is told.
    assert.ok(empty <= 2, `${empty} of 40 frames were empty`);
    await page.locator('tr[aria-rowindex="100001"]').waitFor();
    assert.ok((await drawn(page)) < 60);
    // The header stays over the column that's pinned.
    const over = await box.evaluate((el) => {
      const { left, top } = el.getBoundingClientRect();
      return document.elementFromPoint(left + 30, top + 20)?.closest("th, td")?.tagName;
    });
    assert.equal(over, "TH");
    await done();
  });

  it("keeps the focus on a row that's scrolled far away", async () => {
    const { page, box, done } = await open();
    await page.getByRole("button", { name: "Guest 3", exact: true }).focus();
    await box.evaluate((el) => (el.scrollTop = 2_000_000));
    await eventually(
      async () => (await page.locator("tr[data-key]").last().innerText()).includes("Guest 4"),
      "scrolled",
    );
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), "Guest 3");
    await page.keyboard.press("Enter");
    assert.equal(await page.locator("[data-pressed]").textContent(), "Guest 3");
    await done();
  });

  it("asks a server only for the parts that are looked at", async () => {
    const { page, box, done } = await open({ isRemote: true });
    await box.evaluate((el) => (el.scrollTop = 1_000_000));
    await eventually(() => page.evaluate(() => window.__offsets.some((offset) => offset > 20_000)), "it was asked");
    await eventually(async () => (await page.locator(".anwyn-data-table-blank").count()) === 0, "all here");
    const offsets = await page.evaluate(() => window.__offsets);
    assert.ok(offsets.length <= 4, offsets.join());
    await done();
  });

  it("widens one column by its edge and leaves the others", async () => {
    for (const dir of ["ltr", "rtl"]) {
      const { page, done } = await open({ count: 20, dir });
      const widths = (): Promise<number[]> =>
        page.locator("th").evaluateAll((all) => all.map((th) => (th as HTMLElement).offsetWidth));
      const was = await widths();
      const edge = await page.locator(".anwyn-data-table-edge").nth(1).boundingBox();
      assert.ok(edge);
      const [x, y] = [edge.x + edge.width / 2, edge.y + edge.height / 2];
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + (dir === "ltr" ? -40 : 40), y, { steps: 4 });
      await page.mouse.up();
      assert.deepEqual(await widths(), [was[0], was[1] - 40, was[2]]);
      await page.locator(".anwyn-data-table-edge").nth(0).focus();
      await page.keyboard.press(dir === "ltr" ? "ArrowRight" : "ArrowLeft");
      assert.equal((await widths())[0], was[0] + 16);
      await done();
    }
  });

  it("asks for its width where a page is as wide as its contents", async () => {
    for (const width of [900, 360]) {
      const { page, done } = await open({ count: 20, isCentred: true }, { width });
      const wide = await page.locator(".anwyn-data-table").evaluate((el) => (el as HTMLElement).offsetWidth);
      assert.ok(width === 900 ? wide === 640 : wide > 280 && wide <= 360, `${wide} in ${width}`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
      await done();
    }
  });

  it("keeps the rows where they are when the first is chosen", async () => {
    const { page, box, done } = await open({ count: 20, pageSize: 10, selectable: true });
    const was = (await box.boundingBox())?.y;
    await page.locator("tr[data-key] input").first().click();
    await page.getByText("1 selected").waitFor();
    await page.getByRole("button", { name: "Export 1" }).waitFor();
    assert.equal((await box.boundingBox())?.y, was);
    await done();
  });

  it("chooses a card on a phone by its box, and presses its button, without opening it", async () => {
    const { page, done } = await open(
      { count: 20, pageSize: 5, selectable: true, isRemovable: true },
      { width: 390, touch: true },
    );
    const card = page.locator("tr[data-key]").first();
    await card.getByRole("checkbox").tap();
    await page.getByText("1 selected").waitFor();
    await card.getByRole("button", { name: "Delete" }).tap();
    assert.equal(await page.locator("[data-pressed]").textContent(), "");
    // What takes the press there is the one that covers the card.
    await card.getByText("Loft").tap({ force: true });
    assert.equal(await page.locator("[data-pressed]").textContent(), "Guest 1");
    await done();
  });

  it("filters by keyboard alone, and Tab goes on from the button", async () => {
    const { page, done } = await open({ count: 40 });
    const filter = page.getByRole("button", { name: "Filter", exact: true });
    await filter.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await page.getByRole("dialog", { name: "Room" }).waitFor();
    await page.keyboard.press("Space");
    await eventually(async () => (await page.locator("[role=status]").textContent()) === "20 rows", "filtered");
    await page.keyboard.press("Escape");
    assert.ok(await filter.evaluate((el) => el === document.activeElement));
    await page.keyboard.press("Tab");
    assert.match((await page.evaluate(() => document.activeElement?.textContent)) ?? "", /^Room Loft/);
    await done();
  });

  it("shows the whole of a button in a card, once", async () => {
    const { page, done } = await open({ count: 20, isRemovable: true }, { width: 390, touch: true });
    const cell = page.locator("tr[data-key]").first().locator("td").last();
    const [outer, inner] = await Promise.all([cell.boundingBox(), cell.getByRole("button").boundingBox()]);
    assert.ok(outer && inner);
    assert.ok(inner.height >= 44 && outer.y <= inner.y && outer.y + outer.height >= inner.y + inner.height);
    assert.equal(await cell.evaluate((el) => getComputedStyle(el, "::before").content), "none");
    assert.equal(await cell.locator("div").evaluate((el) => el.scrollHeight - el.clientHeight), 0);
    await done();
  });

  it("is cards on a phone, all as tall, with room for a finger", async () => {
    const { page, box, done } = await open({ selectable: true }, { width: 360, touch: true, dark: true });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
    await box.evaluate((el) => (el.scrollTop = 3_000_000));
    await pause(page, 200);
    const tall = await page
      .locator("tr[data-key]")
      .evaluateAll((all) => all.map((tr) => (tr as HTMLElement).offsetHeight));
    assert.equal(new Set(tall).size, 1);
    assert.ok(tall.length > 5);
    for (const button of await page.locator(".anwyn-data-table-tools button:visible").all())
      assert.ok(((await button.boundingBox())?.height ?? 0) >= 41, await button.innerText());
    await page.getByLabel("Sort by").selectOption("total");
    await eventually(
      async () => (await page.locator("tr[data-key] >> nth=0").innerText()).includes("Guest 1\n"),
      "sorted",
    );
    await done();
  });

  it("keeps the focus while it tries again, says how it went, and leaves it by the count", async () => {
    const { page, done } = await open({ isRemote: true, count: 60, pageSize: 20, failures: 2 });
    const again = page.getByRole("button", { name: "Try again" });
    const held = (): Promise<string> => page.evaluate(() => document.activeElement?.textContent ?? "");
    const failed = page.locator('.anwyn-data-table-failed [role="alert"]');
    await again.focus();
    await page.keyboard.press("Enter");
    // Emptied and filled, so it's said a second time.
    await eventually(async () => (await failed.textContent()) === "", "the first reason gone");
    assert.equal(await held(), "Try again");
    await eventually(async () => (await failed.textContent()) !== "", "it failed again");
    assert.equal(await held(), "Try again");
    await page.keyboard.press("Enter");
    await eventually(async () => (await again.count()) === 0, "the rows came");
    assert.equal(await held(), "1 to 20 of 60");
    await done();
  });

  it("leaves the focus by the count when what cleared the search is gone", async () => {
    const { page, done } = await open({ count: 60, pageSize: 20 });
    await page
      .getByRole("searchbox")
      .or(page.getByRole("textbox", { name: "Search" }))
      .first()
      .fill("nobody");
    const clear = page.locator(".anwyn-data-table-empty button");
    await clear.focus();
    await page.keyboard.press("Enter");
    await eventually(async () => (await clear.count()) === 0, "all back");
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("role")), "status");
    await done();
  });
});
