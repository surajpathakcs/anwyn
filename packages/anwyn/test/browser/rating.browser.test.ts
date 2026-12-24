import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { engine, eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const read = async (page: Page, what: "told" | "heard" | "sent"): Promise<unknown> =>
  JSON.parse((await page.locator(`[data-${what}]`).textContent()) ?? "[]") as unknown;

/** The middle of a star of the first rating, counted from 1. */
const middle = async (page: Page, star: number): Promise<[number, number]> => {
  const box = await page
    .locator(".anwyn-rating-star")
    .nth(star - 1)
    .boundingBox();
  assert.ok(box);
  return [box.x + box.width / 2, box.y + box.height / 2];
};
const given = (page: Page): Promise<string | null> =>
  page.evaluate(() => document.querySelector<HTMLInputElement>('[name="stay"]:checked')?.value ?? null);
/** How many stars look full, once the colour has got there. */
const looks = (page: Page, full: number): Promise<void> =>
  eventually(
    () =>
      page.evaluate((n) => {
        const stars = document.querySelector(".anwyn-rating-stars");
        return !!stars && Number(getComputedStyle(stars).getPropertyValue("--anwyn-rating-at")) === n;
      }, full),
    `${full} stars are full`,
  );

describe("rating in a real browser", () => {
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

  const open = async (props = {}, options = {}): Promise<{ page: Page; errors: () => string[] }> => {
    const page = await browser.newPage(options);
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "rating", props);
    return { page, errors };
  };

  it("shows what the mouse would give, gives it, and takes it back", async () => {
    const { page, errors } = await open();
    // Listeners that aren't React's hear of both as well.
    await page.evaluate(() => {
      const form = document.querySelector("form");
      const say = (event: Event): unknown =>
        form && (document.body.dataset.said += `${event.type}=${new FormData(form).getAll("stay").join()} `);
      document.body.dataset.said = "";
      form?.addEventListener("input", say);
      form?.addEventListener("change", say);
    });
    await page.mouse.move(...(await middle(page, 4)));
    await looks(page, 4);
    assert.equal(await given(page), null);
    await page.mouse.click(...(await middle(page, 4)));
    assert.equal(await given(page), "4");
    await page.mouse.click(...(await middle(page, 4)));
    assert.equal(await given(page), null);
    // The mouse is still there, and mustn't hide that it's gone.
    await looks(page, 0);
    assert.deepEqual(await read(page, "told"), [4, null]);
    assert.deepEqual(await read(page, "heard"), ["4", ""]);
    assert.equal(await page.evaluate(() => document.body.dataset.said), "input=4 change=4 input= change= ");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("a double click gives, and doesn't take back", async () => {
    const { page } = await open();
    await page.mouse.dblclick(...(await middle(page, 4)));
    assert.equal(await given(page), "4");
    assert.deepEqual(await read(page, "told"), [4]);
    await looks(page, 4);
    // On its own a press still takes it back.
    await page.mouse.click(...(await middle(page, 4)));
    assert.equal(await given(page), null);
    await page.close();
  });

  it("gives where a slide is let go, not where it began", async () => {
    const { page } = await open();
    await page.mouse.move(...(await middle(page, 2)));
    await page.mouse.down();
    await page.mouse.move(...(await middle(page, 5)), { steps: 5 });
    await looks(page, 5);
    assert.deepEqual(await read(page, "told"), []);
    await page.mouse.up();
    assert.equal(await given(page), "5");
    // Out and home again changes nothing, and neither does one that's called off.
    await page.mouse.down();
    await page.mouse.move(...(await middle(page, 1)), { steps: 5 });
    await page.mouse.move(...(await middle(page, 5)), { steps: 5 });
    await page.mouse.up();
    await page.mouse.down();
    await page.mouse.move(...(await middle(page, 2)), { steps: 5 });
    await page.keyboard.press("Escape");
    await page.mouse.up();
    await looks(page, 5);
    assert.deepEqual(await read(page, "told"), [5]);
    // The next press isn't taken for the end of a slide.
    await page.mouse.click(...(await middle(page, 3)));
    assert.equal(await given(page), "3");
    await page.close();
  });

  it("by keyboard: Space and the arrows give, Delete takes back", async () => {
    const { page } = await open({ half: true });
    await page.getByRole("radio", { name: "0.5 stars, Poor" }).focus();
    await page.keyboard.press("Space");
    await page.keyboard.press("ArrowRight");
    assert.equal(await given(page), "1");
    await page.keyboard.press("Delete");
    assert.equal(await given(page), null);
    await looks(page, 0);
    await page.keyboard.press("Space");
    assert.equal(await given(page), "1");
    assert.deepEqual(await read(page, "told"), [0.5, 1, null, 1]);
    await page.close();
  });

  it("is sent, reset and asked for like any radio", async () => {
    const { page } = await open({ required: true });
    await page.getByRole("button", { name: "Send" }).click();
    assert.deepEqual(await read(page, "sent"), []);
    await page.mouse.click(...(await middle(page, 3)));
    await page.getByRole("button", { name: "Send" }).click();
    assert.deepEqual(await read(page, "sent"), ["stay=3&breakfast=2"]);
    await page.getByRole("button", { name: "Start again" }).click();
    await looks(page, 0);
    assert.equal(await given(page), null);
    // The same one again still counts after a reset.
    await page.mouse.click(...(await middle(page, 3)));
    assert.equal(await given(page), "3");
    assert.deepEqual(await read(page, "told"), [3, 3]);
    await page.close();
  });

  it("in our form it is gone to, described, and forgiven once it's given", async () => {
    const { page } = await open({ ours: true, required: true });
    await page.getByRole("button", { name: "Send" }).click();
    const first = page.getByRole("radio", { name: "1 star, Poor" });
    await eventually(() => first.evaluate((el) => el === document.activeElement), "the focus goes to the stars");
    const note = await first.evaluate(
      (el) => document.getElementById(el.getAttribute("aria-describedby") ?? "")?.textContent,
    );
    assert.ok(note);
    await page.mouse.click(...(await middle(page, 4)));
    await eventually(async () => (await page.locator(".anwyn-form-note").count()) === 0, "the note goes");
    // Taken back, it's asked for again.
    await page.mouse.click(...(await middle(page, 4)));
    await page.locator(".anwyn-form-note").waitFor();
    await page.close();
  });

  it("stays as it is when the app says so, and when it's disabled", async () => {
    const { page } = await open({ stubborn: true });
    await page.mouse.click(...(await middle(page, 5)));
    await page.mouse.click(...(await middle(page, 3)));
    await looks(page, 3);
    assert.equal(await given(page), "3");
    assert.deepEqual(await read(page, "told"), [5, null]);
    await page.getByRole("button", { name: "Start again" }).click();
    assert.equal(await given(page), "3");

    await mount(page, "rating", { disabled: true });
    await page.mouse.move(...(await middle(page, 1)));
    await page.mouse.down();
    await page.mouse.move(...(await middle(page, 4)), { steps: 4 });
    await page.mouse.up();
    await looks(page, 0);
    assert.deepEqual(await read(page, "told"), []);
    await page.close();
  });

  it("from right to left, and in rows, it is where it looks", async () => {
    const { page } = await open({ dir: "rtl" });
    const [first] = await middle(page, 1);
    const [last] = await middle(page, 5);
    assert.ok(first > last);
    await page.mouse.move(...(await middle(page, 1)));
    await page.mouse.down();
    await page.mouse.move(...(await middle(page, 4)), { steps: 4 });
    await page.mouse.up();
    assert.equal(await given(page), "4");

    await mount(page, "rating", { max: 30, style: { width: 240 } });
    assert.ok((await middle(page, 30))[1] > (await middle(page, 1))[1]);
    await page.mouse.move(...(await middle(page, 1)));
    await page.mouse.down();
    await page.mouse.move(...(await middle(page, 30)), { steps: 6 });
    await page.mouse.up();
    assert.equal(await given(page), "30");
    await page.close();
  });

  it("a finger slides across it, and scrolls the page up and down", { skip: engine !== "chrome" }, async () => {
    const { page } = await open({}, { hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });
    const cdp = await page.context().newCDPSession(page);
    const touch = (type: string, at?: [number, number]): Promise<unknown> =>
      cdp.send("Input.dispatchTouchEvent", {
        type: type as "touchStart",
        touchPoints: at ? [{ x: at[0], y: at[1] }] : [],
      });
    const cell = await page.locator(".anwyn-rating-star").first().boundingBox();
    assert.ok(cell && cell.width >= 44 && cell.height >= 44);

    const [x2, y] = await middle(page, 2);
    const [x4] = await middle(page, 4);
    await touch("touchStart", [x2, y]);
    for (let i = 1; i <= 8; i++) await touch("touchMove", [x2 + ((x4 - x2) * i) / 8, y]);
    await looks(page, 4);
    await touch("touchEnd");
    await eventually(async () => (await given(page)) === "4", "four are given");

    const before = await page.evaluate(() => scrollY);
    await touch("touchStart", [x2, y]);
    for (let i = 1; i <= 8; i++) await touch("touchMove", [x2, y - i * 20]);
    await touch("touchEnd");
    await eventually(async () => (await page.evaluate(() => scrollY)) > before + 50, "the page scrolls");
    assert.deepEqual(await read(page, "told"), [4]);
    await page.close();
  });
});
