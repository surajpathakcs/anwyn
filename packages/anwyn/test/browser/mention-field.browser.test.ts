import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { engine, eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("mention field in a real browser", () => {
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
    await mount(page, "mention-field", props, { width });
    const area = page.locator(".anwyn-mention-view > textarea").first();
    await area.click();
    await page.keyboard.press("Control+End");
    const selected = (): Promise<string> =>
      area.evaluate((el: HTMLTextAreaElement) => el.value.slice(el.selectionStart, el.selectionEnd));
    return { page, errors, area, selected, keys: page.keyboard, panel: page.locator(".anwyn-mention-panel") };
  };

  it("opens beneath the letter, and the name becomes one thing that undo knows of", async () => {
    const { page, errors, area, selected, keys, panel } = await open();
    await keys.type("Table for @el");
    await panel.waitFor();
    // Once it has come in.
    await panel.evaluate((el) => Promise.allSettled(el.getAnimations().map((move) => move.finished)));
    const at = await page.evaluate(() => {
      const text = document.querySelector(".anwyn-mention-layer")?.firstChild;
      const list = document.querySelector(".anwyn-mention-panel");
      if (!text || !list) return null;
      const range = document.createRange();
      range.setStart(text, 10);
      range.setEnd(text, 11);
      const [letter, box] = [range.getBoundingClientRect(), list.getBoundingClientRect()];
      return { aside: box.left - letter.left, below: box.top - letter.bottom };
    });
    assert.ok(at && Math.abs(at.aside) < 1 && Math.abs(at.below - 6) < 1.5, JSON.stringify(at));

    await keys.press("Enter");
    assert.equal(await area.inputValue(), "Table for @Elif Aydın ");
    assert.equal(await page.locator("#heard").textContent(), '["Table for @[Elif Aydın](p2) "]');
    await keys.press("Backspace");
    await keys.press("Backspace");
    assert.equal(await selected(), "@Elif Aydın");
    await keys.press("Backspace");
    assert.equal(await area.inputValue(), "Table for ");
    await keys.press("Control+z");
    assert.equal(await page.locator("#heard").textContent(), '["Table for @[Elif Aydın](p2)"]');
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("the layer breaks its lines where the text area does, and the beds lie under the names", async () => {
    const start = `${"@[Una Vaz](p4), @[Elif Aydın](p2) and AV@[Tomás Vaz](p3)’s. ".repeat(6)}${"w".repeat(60)}\n\tfin\n`;
    const { page, errors } = await open({ start, maxRows: 5 });
    const off = await page.evaluate(() => {
      const [area, layer] = [
        document.querySelector<HTMLTextAreaElement>(".anwyn-mention-view > textarea"),
        document.querySelector<HTMLElement>(".anwyn-mention-layer"),
      ];
      const [stage, text] = [document.getElementById("stage"), layer?.firstChild];
      if (!area || !layer || !stage || !text) return ["nothing there"];
      const wrong: string[] = [];
      for (let width = 260; width < 480; width += 7.3) {
        stage.style.width = `${width}px`;
        const its = area.scrollHeight;
        if (area.clientWidth !== layer.clientWidth || Math.abs(its - layer.offsetHeight) > 1 || area.scrollTop !== 0) {
          wrong.push(`${width}: ${its} ${layer.offsetHeight}`);
        }
      }
      return wrong;
    });
    assert.deepEqual(off, []);
    await eventually(async () => {
      const gap = await page.evaluate(() => {
        const text = document.querySelector(".anwyn-mention-layer")?.firstChild;
        const bed = document.querySelector(".anwyn-mention-beds > span");
        if (!text || !bed) return 99;
        const range = document.createRange();
        range.setStart(text, 0);
        range.setEnd(text, 8);
        const [name, box] = [range.getBoundingClientRect(), bed.getBoundingClientRect()];
        return Math.abs(name.left - box.left) + Math.abs(name.top - box.top) + Math.abs(name.right - box.right);
      });
      return gap < 0.5;
    }, "a bed as large as its name");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("follows the caret down, stands above when there's no room below, and closes when its line is scrolled away", async () => {
    const { page, errors, area, keys, panel } = await open({ minRows: 2, maxRows: 4 });
    await keys.type("one\ntwo\nthree\nfour\nfive\nsix\n@");
    await panel.waitFor();
    await page.evaluate(() => {
      const stage = document.getElementById("stage");
      if (stage) Object.assign(stage.style, { position: "fixed", bottom: "0" });
    });
    await keys.type("a");
    await eventually(async () => (await panel.getAttribute("data-anwyn-side")) === "top", "the list above the line");
    await area.evaluate((el) => el.parentElement?.scrollTo(0, 0));
    await panel.waitFor({ state: "detached" });
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("whole words from a phone's keyboard work, and so does a tap", { skip: engine !== "chrome" }, async () => {
    const { page, errors, area, panel } = await open();
    const phone = await page.context().newCDPSession(page);
    await phone.send("Input.insertText", { text: "For " });
    await phone.send("Input.insertText", { text: "@Tom" });
    await panel.getByRole("option").first().click();
    assert.equal(await area.inputValue(), "For @Tomás Vaz ");
    assert.ok(await area.evaluate((el) => el === document.activeElement));
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("a slow search shows what it had, then what's new, and a failed one goes again", async () => {
    const { page, errors, keys, panel } = await open({ slow: true });
    await keys.type("@");
    await panel.getByText("Looking…").waitFor();
    await panel.getByText("Ailsa Munro").waitFor();
    await keys.type("V");
    assert.equal(await panel.getByRole("option", { disabled: true }).count(), 3);
    await keys.type("a");
    await panel.getByText("Ailsa Munro").waitFor({ state: "detached" });
    await keys.press("Backspace");
    await keys.press("Backspace");
    await keys.type("W");
    await panel.getByText("Try again").waitFor();
    await keys.press("Enter");
    await panel.getByText("Wei Tan").waitFor();
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("a name that there's no room for stays out, and what was typed can still be undone", async () => {
    const { page, errors, area, keys, panel } = await open({ maxLength: 20 });
    await keys.type("Hello from me @ail");
    await panel.waitFor();
    await keys.press("Enter");
    assert.equal(await area.inputValue(), "Hello from me @ail");
    await page.getByText("No room for Ailsa Munro.").waitFor();
    await keys.press("ControlOrMeta+z");
    assert.ok((await area.inputValue()).length < 18);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("the beds follow the letters when only the spacing, the weight or the direction changes", async () => {
    const { page, errors } = await open({ start: "Hi, tell @[Una Vaz](p4) and @[Wei Tan](p5)" });
    const styles = ["letter-spacing: 0.12em", "word-spacing: 0.16em", "font-weight: 700", "direction: rtl", ""];
    for (const style of styles) {
      await page.locator(".anwyn-mention").evaluate((el, css) => el.setAttribute("style", css), style);
      const gap = (): Promise<number> =>
        page.evaluate(() => {
          const text = document.querySelector(".anwyn-mention-layer")?.firstChild;
          const bed = document.querySelector(".anwyn-mention-beds > span:last-child");
          if (!text || !bed) return 99;
          const range = document.createRange();
          range.setStart(text, 22);
          range.setEnd(text, 30);
          const [name, box] = [range.getBoundingClientRect(), bed.getBoundingClientRect()];
          return Math.abs(name.left - box.left) + Math.abs(name.right - box.right);
        });
      await eventually(async () => (await gap()) < 0.5, `beds in their place with "${style}"`);
    }
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("a name that's cut and pasted, or dragged to another field, stays one", async () => {
    const { page, errors, area, keys, panel } = await open({ start: "Ask @[Una Vaz](p4) now", pair: true });
    const heard = page.locator("#heard");
    await area.evaluate((el: HTMLTextAreaElement) => el.setSelectionRange(4, 13));
    await keys.press("ControlOrMeta+x");
    assert.equal(await heard.textContent(), '["Ask now"]');
    await keys.press("ControlOrMeta+Home");
    await keys.press("ControlOrMeta+v");
    assert.equal(await heard.textContent(), '["@[Una Vaz](p4) Ask now"]');
    assert.equal(await panel.count(), 0);
    await keys.press("ControlOrMeta+z");
    await keys.press("ControlOrMeta+z");
    assert.equal(await heard.textContent(), '["Ask @[Una Vaz](p4) now"]');

    await area.evaluate((el: HTMLTextAreaElement) => el.setSelectionRange(4, 12));
    const bed = await page.locator(".anwyn-mention-beds > span").boundingBox();
    const other = page.getByLabel("Note to self");
    const to = await other.boundingBox();
    assert.ok(bed && to);
    await page.mouse.move(bed.x + 20, bed.y + 8);
    await page.mouse.down();
    await page.mouse.move(to.x + 30, to.y + 8, { steps: 8 });
    await page.mouse.up();
    await eventually(async () => (await other.inputValue()) === "@Una Vaz", "the name in the other field");
    const self = await page.evaluate(() => new FormData(document.querySelector("form") ?? undefined).get("self"));
    assert.equal(self, "@[Una Vaz](p4)");
    assert.equal(await panel.count(), 0);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("Escape closes the list and not the dialog around it", async () => {
    const { page, errors, keys, panel } = await open({ dialog: true });
    await keys.type("@");
    await panel.waitFor();
    await keys.press("Escape");
    await panel.waitFor({ state: "detached" });
    assert.equal(await page.locator("dialog[open]").count(), 1);
    await keys.press("Escape");
    await eventually(async () => (await page.locator("dialog[open]").count()) === 0, "the dialog closed");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("is sent, reset and required like any field, and what an app refuses leaves the caret alone", async () => {
    const { page, errors, area, keys } = await open({ plain: true, required: true });
    await page.getByText("Send").click();
    assert.equal(await page.locator("#sent").textContent(), "");
    await area.click();
    await keys.type("#lo");
    await keys.press("Tab");
    await page.getByText("Send").click();
    assert.equal(await page.locator("#sent").textContent(), '["#[The loft](r1) "]');
    await page.getByText("Start again").click();
    await eventually(async () => (await area.inputValue()) === "", "an empty note again");

    await mount(page, "mention-field", { strict: true, start: "Hi @[Una Vaz](p4)" }, { width: 480 });
    await area.click();
    await keys.press("Control+Home");
    await keys.type("axb");
    assert.equal(await area.inputValue(), "abHi @Una Vaz");
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
