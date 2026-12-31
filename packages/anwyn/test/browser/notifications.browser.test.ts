import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, pause, startAtTop, watchErrors } from "./helpers";
import { startServer } from "./server";

const row = (page: Page, id: string) => page.locator(`[data-id="${id}"]`);
const top = async (page: Page, id: string) => (await row(page, id).boundingBox())?.y ?? NaN;
const scroller = (page: Page) => page.locator(".anwyn-notifications-scroll");
const add = (page: Page, id: string, more: Record<string, unknown> = {}) =>
  page.evaluate(([i, m]) => window.__notify.add({ ...(m as object), id: i as string }), [id, more] as const);
const focused = (page: Page) =>
  page.evaluate(
    () => document.activeElement?.closest("[data-id]")?.getAttribute("data-id") ?? document.activeElement?.tagName,
  );

async function still(page: Page, id: string, was: number, what: string): Promise<void> {
  await pause(page, 80);
  const is = await top(page, id);
  assert.ok(Math.abs(is - was) <= 1, `${what}: ${id} went from ${was} to ${is}`);
}

describe("notification centre in a real browser", () => {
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

  async function start(props: Record<string, unknown> = {}): Promise<Page> {
    const page = await browser.newPage({ viewport: { width: 900, height: 800 } });
    await openHarness(page, server.url);
    await mount(page, "notifications", props);
    return page;
  }

  for (const down of [0, 400]) {
    it(`keeps the row being read still, scrolled ${down}`, async () => {
      const page = await start();
      const errors = watchErrors(page);
      await scroller(page).evaluate((el, y) => (el.scrollTop = y), down);
      const box = await scroller(page).boundingBox();
      assert.ok(box);
      await page.mouse.move(box.x + 120, box.y + 420);
      await pause(page, 80);
      const id = await page.evaluate(
        ([x, y]) => document.elementFromPoint(x, y)?.closest("[data-id]")?.getAttribute("data-id"),
        [box.x + 120, box.y + 420] as const,
      );
      assert.ok(id);
      const n = Number(id.slice(1));
      const was = await top(page, id);

      await add(page, "fresh", { at: new Date().toISOString() });
      await still(page, id, was, "one arrives");
      await page.getByRole("button", { name: /1 new/ }).waitFor();
      await add(page, `n${n + 2}`, { at: new Date().toISOString(), title: "Changed, and longer ".repeat(8) });
      await still(page, id, was, "one below comes again");
      await add(page, `n${n - 1}`, { text: "A much longer line. ".repeat(10) });
      await still(page, id, was, "one above grows");
      await row(page, id).locator(".anwyn-notifications-dot").dispatchEvent("click");
      await still(page, id, was, "it is read");

      for (const gone of [`n${n - 1}`, `n${n - 2}`]) {
        await page.evaluate((i) => window.__notify.drop(i), gone);
        await still(page, id, was, "the app takes one out above");
      }
      await add(page, "late", { at: new Date(Date.now() - 90000).toISOString() });
      await still(page, id, was, "a late one");

      // Removed above and below by their buttons, then refused.
      await page.evaluate(() => (window.__notify.refuse = "reject"));
      for (const gone of [`n${n - 3}`, `n${n + 1}`]) {
        await row(page, gone).locator(".anwyn-notifications-remove").dispatchEvent("click");
        await still(page, id, was, "removed, with its undo");
      }
      await page.getByRole("alert").getByText("remove that").waitFor({ timeout: 8000 });
      await still(page, id, was, "brought back");

      await page.evaluate(() => (window.__notify.refuse = ""));
      await row(page, `n${n - 3}`)
        .locator(".anwyn-notifications-remove")
        .dispatchEvent("click");
      await row(page, `n${n - 3}`).waitFor({ state: "detached", timeout: 8000 });
      await still(page, id, was, "gone for good");

      // Away, the room is given back; the new one is let in by its button.
      await page.mouse.move(880, 780);
      await page.getByRole("button", { name: /new/ }).click();
      await eventually(async () => (await scroller(page).evaluate((el) => el.scrollTop)) === 0, "scrolled to the top");
      assert.equal((await page.locator("[data-id]").first().getAttribute("data-id")) !== "n0", true);
      assert.deepEqual(errors(), []);
      await page.close();
    });
  }

  it("keeps the focus somewhere when the focused row goes", async () => {
    const page = await start({ count: 4 });
    await row(page, "n0").focus();
    await page.keyboard.press("ArrowDown");
    assert.equal(await focused(page), "n1");
    await page.keyboard.press("Delete");
    await eventually(async () => (await page.evaluate(() => document.activeElement?.textContent)) === "Undo", "undo");
    await page.keyboard.press("Enter");
    await eventually(async () => (await focused(page)) === "n1", "back on the row");
    await page.evaluate(() => window.__notify.drop("n1"));
    await eventually(async () => (await focused(page)) === "n2", "the next one");
    await page.keyboard.press("Delete");
    await page.keyboard.press("ArrowDown");
    assert.equal(await focused(page), "n3");
    const was = await top(page, "n3");
    await row(page, "n2").waitFor({ state: "detached", timeout: 8000 });
    await still(page, "n3", was, "the one above the focus folds, at the top");
    assert.equal(await focused(page), "n3");
    await add(page, "n3", { title: "Again" });
    await page
      .getByRole("button", { name: /new/ })
      .waitFor({ state: "detached" })
      .catch(() => {});
    assert.equal(await focused(page), "n3");
    await page.close();
  });

  for (const [down, id] of [
    [0, "n3"],
    [150, "n5"],
  ] as const)
    it(`keeps the row being read still when one above grows by itself, scrolled ${down}`, async () => {
      const page = await start({ growing: "n1" });
      await startAtTop(page);
      await scroller(page).evaluate((el, y) => (el.scrollTop = y), down);
      await row(page, id).hover();
      const was = await top(page, id);
      for (const lines of [5, 2, 7]) {
        await page.evaluate((n) => window.__grow(n), lines);
        await still(page, id, was, `to ${lines} lines`);
      }
      await page.close();
    });

  it("holds while the window is away, and not once the list is left", async () => {
    const page = await start();
    await startAtTop(page);
    await row(page, "n0").focus();
    const was = await top(page, "n0");
    await page.evaluate(() => document.activeElement?.dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
    await add(page, "fresh");
    await still(page, "n0", was, "one arrives");
    await page.evaluate(() => window.__notify.drop("fresh"));
    await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    assert.equal(await focused(page), "BODY");
    await add(page, "later");
    await row(page, "later").waitFor({ timeout: 5000 });
    await page.close();
  });

  it("gives the focus of a button that goes to the row that's next", async () => {
    const page = await start({ older: 6 });
    await startAtTop(page);
    await row(page, "n0").focus();
    await add(page, "fresh");
    await page.getByRole("button", { name: "1 new" }).focus();
    await page.evaluate(() => window.__notify.drop("fresh"));
    await eventually(async () => (await focused(page)) === "n0", "from the pill to the first row");
    await page.getByRole("button", { name: "Show older" }).focus();
    await page.keyboard.press("Enter");
    await eventually(async () => (await focused(page)) === "n30", "to the first older one");
    const [box, view] = [await row(page, "n30").boundingBox(), await scroller(page).boundingBox()];
    assert.ok(box && view && box.y >= view.y && box.y + box.height <= view.y + view.height + 1, "it can be seen");
    await page.close();
  });

  it("asks for what was removed when the page is left", async () => {
    const page = await start();
    await page.evaluate(() => {
      window.__notify.removed.push = (...ids) => (sessionStorage.setItem("removed", ids.join()), 0);
    });
    await row(page, "n1").focus();
    await page.keyboard.press("Delete");
    await page.reload();
    assert.equal(await page.evaluate(() => sessionStorage.getItem("removed")), "n1");
    await page.close();
  });

  it("opens a new tab when a row is pressed with the key for it", async () => {
    const page = await start();
    await startAtTop(page);
    const words = row(page, "n1").getByText("Room 4");
    const [tab] = await Promise.all([
      page.context().waitForEvent("page"),
      words.click({ modifiers: ["ControlOrMeta"] }),
    ]);
    await tab.waitForURL(/#opened$/);
    assert.equal(new URL(page.url()).hash, "");
    await words.click();
    assert.equal(new URL(page.url()).hash, "#opened");
    await page.close();
  });

  it("flicks a row away, and a press that scrolls does nothing", async () => {
    const page = await start();
    const box = await row(page, "n2").boundingBox();
    assert.ok(box);
    const x = box.x + 200;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 4, y - 60, { steps: 6 });
    await page.mouse.up();
    assert.equal(await row(page, "n2").getAttribute("data-unread"), "true");
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 260, y, { steps: 8 });
    await page.mouse.up();
    await row(page, "n2").getByRole("button", { name: "Undo" }).waitFor();
    assert.equal(new URL(page.url()).hash, "");
    await page.close();
  });

  it("unfolds the earlier ones of a thread, and folds them back, also halfway", async () => {
    const page = await start({ count: 6 });
    const errors = watchErrors(page);
    await add(page, "one", { group: "g", at: new Date(Date.now() - 2000).toISOString() });
    await add(page, "two", { group: "g", at: new Date(Date.now() - 1000).toISOString() });
    await row(page, "two").getByRole("button", { name: "1 earlier" }).waitFor();
    const height = (id: string) => row(page, id).evaluate((el) => el.getBoundingClientRect().height);
    /** Presses, and gives the row's height as it starts and halfway. Then it goes on. */
    const press = () =>
      row(page, "two").evaluate(async (head) => {
        head.querySelector<HTMLButtonElement>("[aria-expanded]")?.click();
        await Promise.resolve();
        const earlier = head.nextElementSibling as HTMLElement;
        const [move] = earlier.getAnimations();
        move.pause();
        return [0, 140].map((at) => {
          move.currentTime = at;
          return earlier.getBoundingClientRect().height;
        });
      });
    const go = () => row(page, "one").evaluate((el) => el.getAnimations().forEach((move) => move.play()));

    const [begins, halfway] = await press();
    await go();
    await pause(page, 500);
    const whole = await height("one");
    assert.ok(begins < 2 && halfway > 5 && halfway < whole - 5, `${begins} ${halfway} ${whole}`);

    const [from, folding] = await press();
    assert.ok(Math.abs(from - whole) < 2 && folding < whole - 5, `${from} ${folding}`);
    // Changed its mind: it opens again from there.
    const [again] = await press();
    assert.ok(Math.abs(again - folding) < 2, `${again} ${folding}`);
    await go();
    await pause(page, 500);
    assert.equal(await height("one"), whole);

    await press();
    await go();
    await eventually(async () => (await row(page, "one").count()) === 0, "the thread is folded");

    // Removed while it folds: the whole thread goes.
    await press();
    await go();
    await pause(page, 500);
    await press();
    await row(page, "two")
      .getByRole("button", { name: "Remove" })
      .evaluate((el: HTMLElement) => el.click());
    await row(page, "two").getByRole("button", { name: "Undo" }).waitFor();
    await eventually(async () => (await row(page, "one").count()) === 0, "the earlier one goes too");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("takes three hundred, and holds its place there too", async () => {
    const page = await start({ count: 300 });
    await scroller(page).evaluate((el) => (el.scrollTop = 9000));
    await pause(page, 100);
    const id = await page.evaluate(() => {
      const box = document.querySelector(".anwyn-notifications-scroll")?.getBoundingClientRect();
      const rows = [...document.querySelectorAll<HTMLElement>("[data-id]")];
      return rows.find((el) => el.getBoundingClientRect().top > (box?.top ?? 0))?.dataset.id;
    });
    assert.ok(id);
    const was = await top(page, id);
    const took = await page.evaluate(async () => {
      const from = performance.now();
      window.__notify.add({ id: "fresh" });
      await new Promise((done) => setTimeout(done, 0));
      return performance.now() - from;
    });
    await still(page, id, was, "arrives among 300");
    assert.ok(took < 500, `took ${took} ms`);
    await page.close();
  });
});
