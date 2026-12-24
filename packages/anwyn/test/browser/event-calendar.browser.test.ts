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

  const open = async (props: object = {}, width = 900): Promise<{ page: Page; errors: () => string[] }> => {
    const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
    const errors = watchErrors(page);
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

  it("is a list where it's narrow, and nothing spills", async () => {
    const { page, errors } = await open({}, 320);
    await page.getByRole("heading", { name: /24 December/ }).waitFor();
    assert.equal(await page.locator(".anwyn-cal-body").count(), 0);
    const spills = await page.locator(".anwyn-cal").evaluate((el) => el.scrollWidth > el.clientWidth);
    assert.equal(spills, false);
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
