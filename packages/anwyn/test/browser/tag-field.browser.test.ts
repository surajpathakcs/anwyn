import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { engine, eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("tag field in a real browser", () => {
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

  const open = async (props = {}, width = 480) => {
    const page: Page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "tag-field", props, { width });
    const line = page.locator(".anwyn-tag-line > input");
    const tags = (): Promise<string[]> => page.locator("ul .anwyn-tag-words").allTextContents();
    /** The words of whatever has the focus, or "line". */
    const at = (): Promise<string> =>
      page.evaluate(() => {
        const el = document.activeElement;
        return el instanceof HTMLInputElement ? "line" : (el?.textContent ?? "");
      });
    return { page, errors, line, tags, at, keys: page.keyboard };
  };

  it("draws the tag around the words where they stand", async () => {
    const { page, errors, line, tags, keys } = await open({ start: ["moss"] });
    await line.hover();
    await line.click();
    await keys.type("heather");
    const typed = await line.evaluate((el) => {
      const { left, top } = el.getBoundingClientRect();
      return { x: left + parseFloat(getComputedStyle(el).paddingLeft), y: top };
    });
    await keys.press("Enter");
    assert.deepEqual(await tags(), ["moss", "heather"]);
    const tag = await page.locator("ul .anwyn-tag-words", { hasText: "heather" }).evaluate((el) => {
      const words = document.createRange();
      words.selectNodeContents(el);
      return { x: words.getBoundingClientRect().left, y: el.getBoundingClientRect().top };
    });
    assert.ok(Math.abs(tag.x - typed.x) < 0.5 && Math.abs(tag.y - typed.y) < 0.5, JSON.stringify({ tag, typed }));
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("the caret walks through the tags, takes one out, and brings it back", async () => {
    const { page, errors, line, tags, at, keys } = await open({ start: ["moss", "fern", "ivy"] });
    await line.click();
    await keys.press("ArrowLeft");
    await keys.press("ArrowLeft");
    assert.equal(await at(), "fern");
    await keys.type("rush,");
    assert.deepEqual(await tags(), ["moss", "fern", "rush", "ivy"]);
    await keys.press("Backspace");
    await keys.press("Backspace");
    assert.deepEqual(await tags(), ["moss", "fern", "ivy"]);
    await keys.press("ControlOrMeta+z");
    assert.deepEqual(await tags(), ["moss", "fern", "rush", "ivy"]);
    await page.locator("ul .anwyn-tag-words", { hasText: "moss" }).dblclick();
    await keys.type("peat");
    await keys.press("Enter");
    assert.equal(await at(), "peat");
    await page.getByRole("button", { name: "Remove peat" }).click();
    assert.equal(await at(), "line");
    assert.deepEqual(await tags(), ["fern", "rush", "ivy"]);
    // What left has faded, and nothing is left of it.
    await eventually(
      async () => (await page.locator(".anwyn-tag-leaving > *").count()) === 0,
      "the last one is gone from the page",
    );
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("two quick Deletes take two tags, and the focus stays in the field", async () => {
    const { page, errors, line, tags, at, keys } = await open({ start: ["moss", "fern", "ivy", "rush"] });
    await line.click();
    await keys.press("ArrowLeft");
    await keys.press("ArrowLeft");
    assert.equal(await at(), "ivy");
    // Both on the page itself: the first is still fading when the second comes.
    await page.evaluate(async () => {
      for (let i = 0; i < 2; i++) {
        const key = new KeyboardEvent("keydown", { key: "Delete", bubbles: true, cancelable: true });
        document.activeElement?.dispatchEvent(key);
        await new Promise((then) => setTimeout(then, 20));
      }
    });
    assert.deepEqual(await tags(), ["moss", "fern"]);
    assert.equal(await at(), "fern");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it(
    "words a phone puts in whole make tags too, and nameless backspaces take them",
    { skip: engine !== "chrome" },
    async () => {
      const { page, errors, line, tags } = await open({ start: ["moss"] });
      const phone = await page.context().newCDPSession(page);
      await line.click();
      await phone.send("Input.insertText", { text: "fern, ivy, ru" });
      assert.deepEqual(await tags(), ["moss", "fern", "ivy"]);
      assert.equal(await line.inputValue(), "ru");
      await line.fill("");
      const erase = () =>
        phone.send("Input.dispatchKeyEvent", {
          type: "keyDown",
          key: "Unidentified",
          windowsVirtualKeyCode: 229,
          commands: ["deleteBackward"],
        });
      await erase();
      assert.equal(await page.locator("ul [data-anwyn-marked]").textContent(), "ivy");
      await page.waitForTimeout(150); // or it's a held key
      await erase();
      assert.deepEqual(await tags(), ["moss", "fern"]);
      assert.deepEqual(errors(), []);
      await page.close();
    },
  );

  it("in a form it's asked for, told of and sent, and the first press on the button counts", async () => {
    const { page, errors, line, tags, keys } = await open({ required: true });
    const send = page.getByRole("button", { name: "Send" });
    await send.click();
    const note = page.getByText("Please add at least one.").first();
    await note.waitFor();
    assert.ok(await line.evaluate((el) => el === document.activeElement));
    await line.fill("ailsa");
    await send.hover();
    await page.mouse.down();
    await page.mouse.up();
    await eventually(async () => (await page.locator("#sent").textContent()) === '["ailsa"]', "it's sent");
    assert.deepEqual(await tags(), ["ailsa"]);
    await line.click();
    await keys.type("who?");
    await keys.press("Enter");
    assert.equal(await line.inputValue(), "who?");
    await page.getByText("who? is no name.").first().waitFor();
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("Escape closes only the list in a dialog, and nothing spills on a small screen", async () => {
    const { page, errors, line, keys } = await open({ dialog: true, suggest: true, start: ["x".repeat(60), "moss"] });
    await page.setViewportSize({ width: 320, height: 640 });
    const list = page.getByRole("listbox");
    await line.click();
    await list.waitFor();
    await keys.press("ArrowDown");
    await keys.press("Escape");
    await list.waitFor({ state: "detached" });
    assert.ok(await page.locator("dialog").evaluate((el: HTMLDialogElement) => el.open));
    const spilt = await page.locator(".anwyn-tag-box").evaluate((box) => {
      const { left, right } = box.getBoundingClientRect();
      return Array.from(box.querySelectorAll(".anwyn-tag-item, .anwyn-tag-line")).filter((el) => {
        const inner = el.getBoundingClientRect();
        return inner.left < left || inner.right > right;
      }).length;
    });
    assert.equal(spilt, 0);
    await keys.press("Escape");
    await eventually(async () => (await page.locator("dialog[open]").count()) === 0, "the dialog closes next");
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
