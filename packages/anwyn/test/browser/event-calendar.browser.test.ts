import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const event = (page: Page, id: string) => page.locator(`.anwyn-cal-body [data-id="${id}"]`).first();
const said = (page: Page): Promise<string | null> => page.getByTestId("said").textContent();
const inTheAir = (page: Page): Promise<number> => page.locator(".anwyn-cal-layer > *").count();

/** The size of a day and an hour, for saying where to in days and hours. */
async function grid(page: Page): Promise<{ day: number; hour: number }> {
  const box = await page.locator(".anwyn-cal-canvas").boundingBox();
  assert.ok(box);
  return { day: box.width / 7, hour: box.height / 24 };
}

/** Takes an event a little below its top (or by its lower edge) and carries it, without letting go. */
async function carry(page: Page, id: string, by: { x: number; y: number }, edge = false): Promise<void> {
  const box = await event(page, id).boundingBox();
  assert.ok(box);
  const [x, y] = [box.x + box.width / 2, edge ? box.y + box.height - 3 : box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + by.x, y + by.y, { steps: 8 });
}

describe("event calendar in a real browser", () => {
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

  const open = async (
    props: object = {},
    width = 900,
    now?: string,
    hasTouch = false,
  ): Promise<{ page: Page; errors: () => string[] }> => {
    const page = await browser.newPage({ viewport: { width: 1100, height: 900 }, hasTouch, isMobile: hasTouch });
    const errors = watchErrors(page);
    if (now) await page.clock.setFixedTime(new Date(now));
    await openHarness(page, server.url);
    await mount(page, "event-calendar", { ...props }, { width });
    return { page, errors };
  };

  it("carries an event to another day and time, and it lands", async () => {
    const { page, errors } = await open({ view: "week" });
    const { day, hour } = await grid(page);
    await carry(page, "boiler", { x: day, y: hour * 1.5 });
    assert.equal(await inTheAir(page), 1);
    assert.match((await page.locator(".anwyn-cal-layer .anwyn-cal-when").textContent()) ?? "", /10:30/);
    await page.mouse.up();
    assert.equal(await said(page), "boiler 2026-12-23T10:30 2026-12-23T11:30");
    await eventually(async () => (await inTheAir(page)) === 0, "it landed");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("pulls an edge, draws on empty time, and leaves a press a press", async () => {
    const { page, errors } = await open({ view: "week" });
    const { hour } = await grid(page);
    await carry(page, "linen", { x: 0, y: hour }, true);
    await page.mouse.up();
    assert.equal(await said(page), "linen 2026-12-24T09:00 2026-12-24T11:00");
    const box = await event(page, "boiler").boundingBox();
    assert.ok(box);
    await page.mouse.move(box.x + 20, box.y + hour * 3 + 5);
    await page.mouse.down();
    await page.mouse.move(box.x + 25, box.y + hour * 5, { steps: 6 });
    await page.mouse.up();
    assert.equal(await said(page), "create 2026-12-22T12:00 2026-12-22T14:00");
    await event(page, "boiler").click();
    assert.equal(await said(page), "open boiler");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("goes home on escape, and when the app says no", async () => {
    const { page, errors } = await open({ view: "week", refuse: true });
    const { day } = await grid(page);
    const home = await event(page, "boiler").boundingBox();
    const isHome = async (): Promise<boolean> => {
      const box = await event(page, "boiler").boundingBox();
      return (await inTheAir(page)) === 0 && Math.abs((box?.x ?? 0) - (home?.x ?? 1)) < 1;
    };
    await carry(page, "boiler", { x: day * 2, y: 0 });
    await page.keyboard.press("Escape");
    await page.mouse.up();
    assert.equal(await said(page), "");
    await eventually(isHome, "it went home on escape");
    await carry(page, "boiler", { x: day * 2, y: 0 });
    await page.mouse.up();
    assert.equal(await said(page), "boiler 2026-12-24T09:00 2026-12-24T10:00");
    await eventually(isHome, "it went home when refused");
    assert.match((await page.locator(".anwyn-cal [role=status]").textContent()) ?? "", /couldn't be moved/);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("is moved by keys, with the focus staying on it", async () => {
    const { page, errors } = await open({ view: "week" });
    await event(page, "boiler").focus();
    for (const key of ["Space", "ArrowDown", "ArrowRight", "Shift+ArrowDown", "Space"]) await page.keyboard.press(key);
    assert.equal(await said(page), "boiler 2026-12-23T09:15 2026-12-23T10:30");
    assert.equal(await page.evaluate(() => (document.activeElement as HTMLElement).dataset.id), "boiler");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("carries across the weeks of a month", async () => {
    const { page } = await open({ view: "month" });
    const week = await page.locator(".anwyn-cal-week").first().boundingBox();
    assert.ok(week);
    await carry(page, "stay", { x: 0, y: -week.height });
    await page.mouse.up();
    assert.equal(await said(page), "stay 2026-12-14 2026-12-16");
    await page.close();
  });

  it("brings today into sight where a week doesn't fit", async () => {
    const { page, errors } = await open({ view: "week", date: "2026-12-21" }, 360, "2026-12-26T10:00");
    const seen = (): Promise<boolean> =>
      page.evaluate(() => {
        const today = document.querySelector(".anwyn-cal-column[data-anwyn-today]")?.getBoundingClientRect();
        const view = document.querySelector("[data-scroll]")?.getBoundingClientRect();
        return !!today && !!view && today.left >= view.left && today.right <= view.right + 1;
      });
    assert.equal(await seen(), false);
    await page.getByRole("button", { name: "Today" }).click();
    await eventually(seen, "today is in sight");
    await page.locator("[data-scroll]").evaluate((el) => (el.scrollLeft = 0));
    assert.equal(await seen(), false);
    await page.getByRole("button", { name: "Today" }).click();
    await eventually(seen, "today is back in sight");
    await page.getByRole("tab", { name: "Day" }).click();
    await page.getByRole("tab", { name: "Week" }).click();
    await eventually(seen, "the day is in sight among its week");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("draws and stretches no further than the last hour", async () => {
    const late = [{ id: "late", title: "Late", start: "2026-12-22T16:00", end: "2026-12-22T17:00" }];
    const { page } = await open({ view: "week", hours: [8, 18], first: late });
    await page.locator("[data-scroll]").evaluate((el) => (el.scrollTop = 9999));
    const box = await page.locator(".anwyn-cal-canvas").boundingBox();
    assert.ok(box);
    const [x, end] = [box.x + box.width / 2, box.y + box.height];
    await page.mouse.move(x, end - 45);
    await page.mouse.down();
    await page.mouse.move(x, end + 25, { steps: 5 });
    await page.mouse.up();
    assert.match((await said(page)) ?? "", /^create 2026-12-24T17:00 2026-12-24T18:00$/);
    const own = await event(page, "late").boundingBox();
    assert.ok(own);
    await carry(page, "late", { x: 0, y: end + 25 - own.y - own.height }, true);
    await page.mouse.up();
    assert.equal(await said(page), "late 2026-12-22T16:00 2026-12-22T18:00");
    await page.close();
  });

  it("ends a title that goes on with an ellipsis, on whole lines", async () => {
    const title = "Ferry in: the Lindqvists, their two dogs, eleven suitcases and a cello that needs a room of its own";
    const first = [45, 60, 90, 120, 150].map((length, i) => ({
      id: `f${length}`,
      title,
      start: `2026-12-2${i + 1}T09:00`,
      end: `2026-12-2${i + 1}T${String(9 + Math.floor(length / 60)).padStart(2, "0")}:${String(length % 60).padStart(2, "0")}`,
    }));
    const { page } = await open({ view: "week", first }, 760);
    for (const { id } of first) {
      const name = await event(page, id)
        .locator(".anwyn-cal-name")
        .evaluate((el) => {
          const style = getComputedStyle(el);
          return {
            lines: Number(style.webkitLineClamp),
            drawn: el.clientHeight / parseFloat(style.lineHeight),
            cut: el.scrollHeight > el.clientHeight + 2,
          };
        });
      // Only a clamped line has an ellipsis: cut by its height alone, a title just stops.
      assert.ok(name.cut && Math.abs(name.lines - name.drawn) < 0.15, `${id}: ${JSON.stringify(name)}`);
    }
    await page.close();
  });

  it("is a list where it's narrow, and nothing spills", async () => {
    const { page, errors } = await open({}, 272, undefined, true);
    await page.getByRole("heading", { name: /24 December/ }).waitFor();
    assert.equal(await page.locator(".anwyn-cal-body").count(), 0);
    const spills = await page.locator(".anwyn-cal").evaluate((el) => el.scrollWidth > el.clientWidth);
    assert.equal(spills, false);
    const lines = await page
      .locator(".anwyn-cal-title")
      .evaluate((el) => el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight));
    assert.ok(lines < 2.2, `the title takes ${lines} lines`);
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
