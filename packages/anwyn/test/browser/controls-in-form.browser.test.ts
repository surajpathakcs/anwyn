import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Locator, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

/** The control a person sees, by its field's name. */
const seen = (page: Page): Record<string, Locator> => ({
  room: page.getByRole("combobox", { name: "Room" }),
  trail: page.getByRole("combobox", { name: "Trail" }),
  kit: page.getByRole("combobox", { name: "Kit" }),
  ferry: page.getByRole("textbox", { name: "Sailing" }),
  "stay.from": page.getByRole("textbox", { name: "From" }),
  "stay.to": page.getByRole("textbox", { name: "To", exact: true }),
  guests: page.getByRole("spinbutton", { name: "Guests" }),
  warmth: page.getByRole("slider", { name: "Warmth" }),
  price: page.getByRole("slider", { name: "Price, lowest" }),
  breakfast: page.getByRole("switch", { name: "Breakfast" }),
  board: page.getByRole("radio", { name: "Loft" }),
  code: page.getByRole("textbox", { name: "Code" }),
  signature: page.getByRole("group", { name: "Guest", exact: true }),
  papers: page.locator('input[type="file"]'),
});

const boxOf = async (at: Locator) => {
  const box = await at.boundingBox();
  assert.ok(box, "it has no box");
  return box;
};
const draw = async (page: Page): Promise<void> => {
  const pad = page.locator(".anwyn-signature-pad");
  await pad.scrollIntoViewIfNeeded();
  const box = await boxOf(pad);
  await page.mouse.move(box.x + 40, box.y + 40);
  await page.mouse.down();
  await page.mouse.move(box.x + 90, box.y + 70, { steps: 4 });
  await page.mouse.up();
};
const write = async (page: Page, at: Locator, text: string, end: string): Promise<void> => {
  await at.click();
  await page.keyboard.type(text);
  await page.keyboard.press(end);
};

/** Fills each in by hand: with the keyboard where it is typed, with the pointer where it is pressed. */
const fill: Record<string, (page: Page, at: Locator) => Promise<void>> = {
  room: async (page, at) => {
    await at.click();
    await page.getByRole("option", { name: "Garden" }).click();
  },
  trail: (page, at) => write(page, at, "sea", "Enter"),
  kit: (page, at) => write(page, at, "fla", "Enter"),
  ferry: async (page) => {
    await page.getByRole("button", { name: "Choose date: Sailing" }).click();
    await page.getByRole("button", { name: /\b14 January 2027/ }).click();
    await page.locator(".anwyn-date-pop").waitFor({ state: "detached" });
  },
  "stay.from": (page, at) => write(page, at, "3/1/27", "Tab"),
  "stay.to": (page, at) => write(page, at, "9/1/27", "Tab"),
  guests: async (page) => page.getByRole("button", { name: "More" }).click(),
  warmth: async (page) => {
    const rail = page.locator(".anwyn-slider").nth(0).locator(".anwyn-slider-lane");
    await rail.scrollIntoViewIfNeeded();
    const box = await boxOf(rail);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  },
  price: async (page, at) => at.press("ArrowRight"),
  breakfast: (_, at) => at.press("Space"),
  board: (page) => page.locator(".anwyn-radio-card").nth(1).click(),
  code: async (page, at) => {
    await at.click();
    await page.keyboard.type("4829");
  },
  signature: draw,
  papers: (_, at) => at.setInputFiles({ name: "a.txt", mimeType: "text/plain", buffer: Buffer.from("a") }),
};
const names = Object.keys(fill);

const heard = async (page: Page): Promise<string[]> =>
  JSON.parse((await page.locator("[data-heard]").textContent()) ?? "[]") as string[];
const focused = (at: Locator): Promise<boolean> => at.evaluate((el) => el === document.activeElement);
const described = (at: Locator): Promise<string> =>
  at.evaluate((el) =>
    (el.getAttribute("aria-describedby") ?? "")
      .split(" ")
      .map((id) => document.getElementById(id)?.textContent ?? "")
      .join(" "),
  );

/** Expected once each has been filled in, in order. */
const told: Record<string, string[]> = {
  room: ["room=garden"],
  trail: ["trail=seaward"],
  kit: ["kit=flask"],
  ferry: ["ferry=2027-01-14"],
  "stay.from": ["stay.from=2027-01-03"],
  "stay.to": ["stay.to=2027-01-09"],
  guests: ["guests=0"],
  warmth: ["warmth=50"],
  price: ["price=1,100"],
  breakfast: ["breakfast=on"],
  board: ["board=garden"],
  code: ["code=4", "code=48", "code=482", "code=4829"],
  signature: ["signature=<svg xmlns"],
  papers: ["papers=a.txt"],
};

describe("controls in a form in a real browser", () => {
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
    props: Record<string, unknown>,
    options: { dark?: boolean } = {},
  ): Promise<{ page: Page; errors: () => string[] }> => {
    const page = await browser.newPage();
    page.setDefaultTimeout(8000);
    const errors = watchErrors(page);
    await openHarness(page, server.url, { reducedMotion: true, ...options });
    await mount(page, "controls-in-form", props);
    return { page, errors };
  };

  it("tells a plain form of each change once, with the new value in it, and not of a reset", async () => {
    const { page, errors } = await open({ plain: true });
    const at = seen(page);
    assert.deepEqual(await heard(page), []);
    let before = 0;
    for (const name of names) {
      await fill[name](page, at[name]);
      await eventually(async () => (await heard(page)).length >= before + told[name].length, `${name} is heard`);
      const all = await heard(page);
      assert.deepEqual(all.slice(before), told[name]);
      before = all.length;
    }
    await page.getByRole("button", { name: "Start again" }).click();
    await page.waitForTimeout(100);
    assert.equal((await heard(page)).length, before);
    const left = await page.evaluate(() => {
      const data = new FormData(document.forms[0]);
      return ["room", "kit", "ferry", "stay.to", "guests", "warmth", "signature"].map((name) => data.get(name));
    });
    assert.deepEqual(left, ["", null, "", "", "", "0", ""]);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  for (const dark of [false, true]) {
    it(`goes to each server error in turn and lets go of it once it's right${dark ? ", in the dark" : ""}`, async () => {
      const { page, errors } = await open({ refuse: names }, { dark });
      const at = seen(page);
      /** Everything a border or a colour could show, around the control. */
      const look = (name: string): Promise<string> =>
        at[name].evaluate((el) => {
          const root = el.closest("[data-anwyn-theme]:not(form)") ?? el;
          return [root, ...root.querySelectorAll("*")]
            .map((one) => getComputedStyle(one))
            .map((style) => style.boxShadow + style.backgroundColor)
            .join();
        });
      const calm = new Map<string, string>();
      for (const name of names) calm.set(name, await look(name));
      await page.getByRole("button", { name: "Send" }).click();
      await page.getByText(`${names.length} things to look at`).waitFor();
      assert.equal(await focused(at.room), true);
      await page.waitForTimeout(300);
      for (const name of names) {
        assert.equal(await at[name].getAttribute("aria-invalid"), "true", name);
        assert.match(await described(at[name]), new RegExp(`Wrong ${name}`));
        assert.notEqual(await look(name), calm.get(name), `${name} looks as if nothing were wrong`);
        // Beneath the control, not in it.
        const [note, control] = await Promise.all([
          page.locator(".anwyn-form-note", { hasText: `Wrong ${name}` }).boundingBox(),
          at[name].evaluate((el) => (el.closest("[data-anwyn-theme]:not(form)") ?? el).getBoundingClientRect().top),
        ]);
        assert.ok(note && note.height > 0 && note.y > control, `${name}: its note is out of place`);
      }
      for (const name of names) {
        await fill[name](page, at[name]);
        await eventually(async () => (await at[name].getAttribute("aria-invalid")) === null, `${name} is let go`);
        assert.equal(await page.getByText(`Wrong ${name}`, { exact: true }).count(), 0);
      }
      await page.getByRole("button", { name: "Send" }).click();
      await eventually(async () => (await page.locator("[data-sent]").textContent()) === "2", "sent again");
      assert.deepEqual(errors(), []);
      await page.close();
    });
  }

  it("goes to what is required and empty, one after the other, by keyboard", async () => {
    const { page, errors } = await open({ required: true });
    const at = seen(page);
    const needed = names.filter((name) => !["warmth", "price", "breakfast", "papers"].includes(name));
    for (const name of needed) {
      const send = page.getByRole("button", { name: "Send" });
      await send.focus();
      await page.keyboard.press("Enter");
      await eventually(() => focused(at[name]), `the focus is on ${name}`);
      assert.equal(await at[name].getAttribute("aria-invalid"), "true", name);
      assert.ok((await described(at[name])).trim(), `${name} is described`);
      await fill[name](page, at[name]);
      await eventually(async () => (await at[name].getAttribute("aria-invalid")) === null, `${name} is let go`);
    }
    await page.getByRole("button", { name: "Send" }).click();
    await eventually(async () => (await page.locator("[data-sent]").textContent()) === "1", "sent");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("puts back what was chosen after a reload", async () => {
    const { page, errors } = await open({ remember: "stay" });
    const at = seen(page);
    const kept = names.filter((name) => !["code", "signature", "papers"].includes(name));
    for (const name of kept) await fill[name](page, at[name]);
    const held = (): Promise<unknown[]> =>
      page.evaluate((all) => {
        const data = new FormData(document.forms[0]);
        return all.map((name) => data.getAll(name));
      }, kept);
    const before = await held();
    await page.reload();
    await page.waitForFunction(() => window.__anwyn?.ready === true);
    await mount(page, "controls-in-form", { remember: "stay" });
    assert.deepEqual(await held(), before);
    assert.match((await at.room.textContent()) ?? "", /Garden/);
    assert.equal(await at.ferry.inputValue(), "14 Jan 2027");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("follows a finger on the slider, and tells the form as it goes", async () => {
    const context = await browser.newContext({ hasTouch: true, viewport: { width: 390, height: 800 } });
    const page = await context.newPage();
    await openHarness(page, server.url);
    await mount(page, "controls-in-form", { plain: true }, { width: 390 });
    const lane = page.locator(".anwyn-slider").nth(0).locator(".anwyn-slider-lane");
    await lane.scrollIntoViewIfNeeded();
    const box = await boxOf(lane);
    await page.touchscreen.tap(box.x + box.width / 4, box.y + box.height / 2);
    assert.deepEqual(await heard(page), ["warmth=25"]);
    await context.close();
  });
});
