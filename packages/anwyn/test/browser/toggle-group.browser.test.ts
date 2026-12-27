import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { engine, eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const read = async (page: Page, what: "told" | "heard" | "sent"): Promise<unknown> =>
  JSON.parse((await page.locator(`[data-${what}]`).textContent()) ?? "[]") as unknown;
const cells = (page: Page) => page.locator(".anwyn-toggles").first().locator("label");
const middle = async (page: Page, i: number): Promise<[number, number]> => {
  const box = await cells(page).nth(i).boundingBox();
  assert.ok(box);
  return [box.x + box.width / 2, box.y + box.height / 2];
};
const chosen = (page: Page): Promise<string | null> =>
  page.evaluate(() => document.querySelector<HTMLInputElement>('[name="show"]:checked')?.value ?? null);

/** Waits for the mark to lie exactly over an option. */
const marked = (page: Page, i: number): Promise<void> =>
  eventually(
    () =>
      page.evaluate((n) => {
        const track = document.querySelector<HTMLElement>(".anwyn-toggle-track");
        const cell = track?.querySelectorAll<HTMLElement>(":scope > label")[n];
        if (!track || !cell) return false;
        const at = (side: string): number =>
          parseFloat(getComputedStyle(track).getPropertyValue(`--anwyn-toggle-${side}`));
        const right = track.offsetWidth - cell.offsetLeft - cell.offsetWidth;
        return Math.abs(at("left") - cell.offsetLeft) < 1 && Math.abs(at("right") - right) < 1;
      }, i),
    `the mark is on option ${i}`,
  );

describe("toggle group in a real browser", () => {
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
    await mount(page, "toggle-group", props);
    return { page, errors };
  };

  it("the mark goes to what is pressed, and turns back halfway", async () => {
    const { page, errors } = await open();
    await marked(page, 1);
    await page.mouse.click(...(await middle(page, 2)));
    await page.mouse.click(...(await middle(page, 0)));
    await marked(page, 0);
    assert.equal(await chosen(page), "Day");
    await page.keyboard.press("ArrowRight");
    await marked(page, 1);
    assert.deepEqual(await read(page, "told"), ["Month", "Day", "Week"]);
    assert.deepEqual(await read(page, "heard"), ["show=Month", "show=Day", "show=Week"]);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("the mark goes to other options too, where the same place is chosen", async () => {
    const { page } = await open();
    await marked(page, 1);
    await page.getByRole("button", { name: "Other options" }).click();
    await page.getByRole("radio", { name: "The afternoon" }).waitFor({ state: "attached" });
    await marked(page, 1);
    const mark = page.locator(".anwyn-toggle-mark").first();
    await eventually(async () => (await mark.evaluate((el) => getComputedStyle(el).opacity)) === "1", "faded in");
    await page.close();
  });

  it("the mark can be slid, and chooses where it's let go", async () => {
    const { page } = await open();
    await page.mouse.move(...(await middle(page, 1)));
    await page.mouse.down();
    await page.mouse.move(...(await middle(page, 2)), { steps: 4 });
    await marked(page, 2);
    assert.equal(await chosen(page), "Week");
    await page.mouse.move(...(await middle(page, 0)), { steps: 6 });
    await page.mouse.up();
    assert.equal(await chosen(page), "Day");
    // Out and home again, and one that's called off.
    await page.mouse.down();
    await page.mouse.move(...(await middle(page, 2)), { steps: 4 });
    await page.mouse.move(...(await middle(page, 0)), { steps: 4 });
    await page.mouse.up();
    await page.mouse.down();
    await page.mouse.move(...(await middle(page, 2)), { steps: 4 });
    await page.keyboard.press("Escape");
    await page.mouse.up();
    await marked(page, 0);
    assert.deepEqual(await read(page, "told"), ["Day"]);
    await page.mouse.click(...(await middle(page, 1)));
    assert.equal(await chosen(page), "Week");
    await page.close();
  });

  it("many: one tab stop, arrows walk past the disabled one, Space presses, and the form hears", async () => {
    const { page } = await open();
    await page.getByRole("radio", { name: "Week" }).focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Space");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    assert.ok(
      await page.getByRole("button", { name: "Strike" }).evaluate((el) => el === document.activeElement),
      "it walked past Underline",
    );
    await page.keyboard.press("Space");
    await page.keyboard.press("Home");
    await page.keyboard.press("Space");
    assert.deepEqual(await read(page, "told"), ["Bold", "Bold,Strike", "Strike"]);
    assert.deepEqual(await read(page, "heard"), [
      "show=Week&style=Bold",
      "show=Week&style=Bold&style=Strike",
      "show=Week&style=Strike",
    ]);
    await page.keyboard.press("Tab");
    assert.ok(await page.getByRole("button", { name: "Send" }).evaluate((el) => el === document.activeElement));
    await page.close();
  });

  it("neighbours that are on have no corners between them", async () => {
    const { page } = await open();
    await page.getByRole("button", { name: "Bold" }).click();
    await page.getByRole("button", { name: "Italic" }).click();
    const clip = (name: string): Promise<string> =>
      page.getByRole("button", { name }).evaluate((el) => getComputedStyle(el, "::before").clipPath);
    await eventually(async () => /round \S+ 0px 0px/.test(await clip("Bold")), "Bold is square at its end");
    await eventually(async () => /round 0px \S+ \S+ 0px/.test(await clip("Italic")), "Italic is square at its start");
    // The mouse is still on Italic, and mustn't darken its words on the dark ground.
    const ink = (name: string): Promise<string> =>
      page.getByRole("button", { name }).evaluate((el) => getComputedStyle(el).color);
    await eventually(async () => (await ink("Bold")) === (await ink("Italic")), "both have the same ink");
    await page.close();
  });

  it("is sent, asked for and reset", async () => {
    const { page } = await open({ required: true, start: "" });
    const send = page.getByRole("button", { name: "Send" });
    await send.click();
    await page.mouse.click(...(await middle(page, 0)));
    await send.click();
    assert.deepEqual(await read(page, "sent"), []);
    // The one that's missing is where the focus goes.
    assert.ok(await page.getByRole("button", { name: "Bold" }).evaluate((el) => el === document.activeElement));
    assert.equal(await page.getByRole("group", { name: "Style" }).getAttribute("aria-invalid"), "true");
    assert.ok(await page.getByText("Please select one of these options.").isVisible(), "it says so");
    await page.keyboard.press("Space");
    await send.click();
    assert.deepEqual(await read(page, "sent"), ["show=Day&style=Bold"]);
    await page.getByRole("button", { name: "Start again" }).click();
    assert.equal(await chosen(page), null);
    assert.equal(await page.locator('[aria-pressed="true"]').count(), 0);
    await page.close();
  });

  it("in our form each is gone to and described by what's wrong with it", async () => {
    const { page } = await open({ ours: true, required: true, start: "" });
    await page.getByRole("button", { name: "Send" }).click();
    await eventually(
      () => page.getByRole("radio", { name: "Day" }).evaluate((el) => el === document.activeElement),
      "the focus goes to the first radio",
    );
    for (const group of [page.getByRole("radiogroup", { name: "Show" }), page.getByRole("group", { name: "Style" })]) {
      assert.equal(await group.getAttribute("aria-invalid"), "true");
      const said = await group.evaluate(
        (el) => document.getElementById(el.getAttribute("aria-describedby") ?? "")?.textContent,
      );
      assert.ok(said);
    }
    await page.keyboard.press("Space");
    await page.getByRole("button", { name: "Bold" }).click();
    await eventually(async () => (await page.locator(".anwyn-form-note").count()) === 0, "both notes go");
    await page.getByRole("button", { name: "Send" }).click();
    await eventually(async () => JSON.stringify(await read(page, "sent")) === '["show=Day&style=Bold"]', "it's sent");
    await page.close();
  });

  it("stays as it is when the app says so, and when it's disabled", async () => {
    const { page } = await open({ stubborn: true });
    await page.mouse.click(...(await middle(page, 2)));
    await page.getByRole("button", { name: "Italic" }).click();
    await marked(page, 1);
    assert.equal(await chosen(page), "Week");
    assert.equal(await page.locator('[aria-pressed="true"]').count(), 1);
    await page.getByRole("button", { name: "Start again" }).click();
    assert.equal(await chosen(page), "Week");

    await mount(page, "toggle-group", { disabled: true });
    await page.mouse.move(...(await middle(page, 1)));
    await page.mouse.down();
    await page.mouse.move(...(await middle(page, 2)), { steps: 4 });
    await page.mouse.up();
    await page.getByRole("button", { name: "Bold" }).click({ force: true });
    assert.deepEqual(await read(page, "told"), []);
    await page.close();
  });

  for (const dir of ["ltr", "rtl"] as const) {
    it(`thirty options scroll, with the chosen one in view, ${dir}`, async () => {
      const spans = Array.from({ length: 30 }, (_, i) => `Week ${i + 1}`);
      const { page } = await open({ spans, start: "Week 20", dir, fill: true, style: { width: 240 } });
      const inView = (name: string): Promise<boolean> =>
        page.evaluate((value) => {
          const list = document.querySelector(".anwyn-toggle-list")?.getBoundingClientRect();
          const cell = document.querySelector(`[value="${value}"]`)?.getBoundingClientRect();
          return !!list && !!cell && cell.left >= list.left - 1 && cell.right <= list.right + 1;
        }, name);
      assert.ok(await inView("Week 20"));
      await marked(page, 19);
      const list = page.locator(".anwyn-toggle-list").first();
      for (const side of ["under", "more"]) assert.notEqual(await list.getAttribute(`data-anwyn-${side}`), null);
      await page.getByRole("radio", { name: "Week 20" }).focus();
      for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowDown");
      await eventually(() => inView("Week 24"), "week 24 comes into view");
      assert.equal(await page.evaluate(() => scrollX), 0);
      // Larger words, as when a font arrives late.
      await page.addStyleTag({ content: "html { font-size: 200% }" });
      await eventually(() => inView("Week 24"), "week 24 stays in view");
      await marked(page, 23);
      await page.close();
    });
  }

  it("a finger slides the mark, and scrolls the page up and down", { skip: engine !== "chrome" }, async () => {
    const { page } = await open({}, { hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });
    const cdp = await page.context().newCDPSession(page);
    const touch = (type: string, at?: [number, number]): Promise<unknown> =>
      cdp.send("Input.dispatchTouchEvent", {
        type: type as "touchStart",
        touchPoints: at ? [{ x: at[0], y: at[1] }] : [],
      });
    const cell = await cells(page).first().boundingBox();
    assert.ok(cell && cell.width >= 44 && cell.height >= 44);
    const [x1, y] = await middle(page, 1);
    const [x2] = await middle(page, 2);
    await touch("touchStart", [x1, y]);
    for (let i = 1; i <= 8; i++) await touch("touchMove", [x1 + ((x2 - x1) * i) / 8, y]);
    await marked(page, 2);
    await touch("touchEnd");
    await eventually(async () => (await chosen(page)) === "Month", "month is chosen");
    const before = await page.evaluate(() => scrollY);
    await touch("touchStart", [x1, y]);
    for (let i = 1; i <= 8; i++) await touch("touchMove", [x1, y - i * 20]);
    await touch("touchEnd");
    await eventually(async () => (await page.evaluate(() => scrollY)) > before + 50, "the page scrolls");
    assert.deepEqual(await read(page, "told"), ["Month"]);
    await page.close();
  });

  it("a mouse gets to every option: by wheel, by drag, and by pressing one that's half seen", async () => {
    const many = Array.from({ length: 30 }, (_, i) => `Week ${i + 1}`);
    const { page } = await open({ spans: many, start: "", styles: many, on: ["Week 15"], style: { width: 240 } });
    for (const i of [0, 1]) {
      const list = page.locator(".anwyn-toggle-list").nth(i);
      const left = (): Promise<number> => list.evaluate((el) => el.scrollLeft);
      const box = await list.boundingBox();
      assert.ok(box);
      const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
      const most = await list.evaluate((el) => el.scrollWidth - el.clientWidth);
      if (i === 1) {
        const cell = await page.getByRole("button", { name: "Week 15" }).boundingBox();
        assert.ok(cell && cell.x >= box.x && cell.x + cell.width <= box.x + box.width, "the one that's on is in view");
      }

      const before = await left();
      const at = await page.evaluate(() => scrollY);
      await page.mouse.move(x, y);
      await page.mouse.wheel(0, 200);
      await eventually(async () => (await left()) === before + 200, "the wheel scrolls it");
      assert.equal(await page.evaluate(() => scrollY), at);
      await page.mouse.wheel(0, most);
      await eventually(async () => Math.abs((await left()) - most) < 2, "it's at the end");
      await page.mouse.wheel(0, 100);
      await eventually(async () => (await page.evaluate(() => scrollY)) > at, "then the page goes on");
      await page.evaluate((to) => window.scrollTo(0, to), at);

      // One that is cut in half by the edge.
      const half = await list.evaluate((el) => {
        const cell = el.querySelectorAll<HTMLElement>(".anwyn-toggle-track > .anwyn-toggle-cell")[9];
        el.scrollTo({ left: cell.offsetLeft + cell.offsetWidth / 2, behavior: "instant" });
        return cell.offsetLeft;
      });
      await page.mouse.click(box.x + 8, y);
      await eventually(async () => (await left()) < half, "it comes into view");
    }
    const list = page.locator(".anwyn-toggle-list").nth(1);
    const box = await list.boundingBox();
    assert.ok(box);
    await list.evaluate((el) => el.scrollTo({ left: 500, behavior: "instant" }));
    const told = await read(page, "told");
    await page.mouse.move(box.x + 150, box.y + 15);
    await page.mouse.down();
    await page.mouse.move(box.x + 50, box.y + 15, { steps: 5 });
    await page.mouse.up();
    assert.equal(await list.evaluate((el) => el.scrollLeft), 600);
    assert.deepEqual(await read(page, "told"), told, "a drag presses nothing");
    await page.close();
  });

  it("in a form the label is seen, with a hint or an error beneath", async () => {
    const { page } = await open({ hint: "You can change it later." });
    const one = page.getByRole("radiogroup", { name: "Show" });
    const label = await page.getByText("Show", { exact: true }).boundingBox();
    const bed = await one.boundingBox();
    assert.ok(label && bed && label.y + label.height < bed.y, "the label is above");
    const described = (): Promise<string | null | undefined> =>
      one.evaluate((el) => document.getElementById(el.getAttribute("aria-describedby") ?? "")?.textContent);
    assert.equal(await described(), "You can change it later.");
    await mount(page, "toggle-group", { hint: "You can change it later.", error: "Not on a Sunday." });
    assert.equal(await described(), "Not on a Sunday.");
    assert.equal(await one.getAttribute("aria-invalid"), "true");
    assert.ok(await page.getByText("Not on a Sunday.").isVisible());
    await page.close();
  });

  it("Toggle turns on and off", async () => {
    const { page } = await open();
    const quiet = page.getByRole("button", { name: "Quiet hours" });
    await quiet.click();
    assert.equal(await quiet.getAttribute("aria-pressed"), "true");
    await quiet.press("Space");
    assert.equal(await quiet.getAttribute("aria-pressed"), "false");
    await page.close();
  });
});
