import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { engine, eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("rich text editor in a real browser", () => {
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

  const open = async (props = {}, { width = 640, isPhone = false } = {}) => {
    const context = await browser.newContext(
      isPhone && engine !== "firefox" ? { viewport: { width: 390, height: 640 }, hasTouch: true, isMobile: true } : {},
    );
    const page: Page = await context.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "editor", props, { width });
    const text = page.locator(".anwyn-editor-text").first();
    const heard = (): Promise<string> => page.locator("#heard").innerText();
    /** What was heard, once React has drawn it. */
    const says = async (want: string): Promise<void> => {
      await eventually(async () => (await heard()) === want, want, 1500).catch(async () =>
        assert.equal(await heard(), want),
      );
    };
    /** Not in Firefox, which empties what a script puts in such an event. */
    const paste = (data: Record<string, string>): Promise<void> =>
      text.evaluate((el, all) => {
        const clipboardData = new DataTransfer();
        for (const [type, value] of Object.entries(all)) clipboardData.setData(type, value);
        el.dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }));
      }, data);
    const selected = (): Promise<string> => page.evaluate(() => getSelection()?.toString() ?? "");
    const focused = (): Promise<string> =>
      page.evaluate(() => {
        const { activeElement: el } = document;
        return el?.className || el?.getAttribute("aria-label") || el?.textContent || el?.tagName || "";
      });
    const tool = (name: string) => page.getByRole("button", { name, exact: true });
    const done = async (): Promise<void> => {
      assert.deepEqual(errors(), []);
      await context.close();
    };
    return { page, text, says, paste, selected, focused, tool, keys: page.keyboard, done, heard };
  };

  it("types, breaks and joins like any other editor", async () => {
    const { text, keys, says, done } = await open();
    await text.click();
    await keys.type("Welcome to the house");
    await keys.press("Enter");
    await keys.type("Breakfast is at eight.");
    await keys.press("Shift+Enter");
    await keys.type("Tea at four.");
    await says("<p>Welcome to the house</p><p>Breakfast is at eight.<br>Tea at four.</p>");
    for (let i = 0; i < 12; i++) await keys.press("ArrowLeft");
    await keys.press("Backspace");
    await says("<p>Welcome to the house</p><p>Breakfast is at eight.Tea at four.</p>");
    await keys.press("Home");
    await keys.press("Backspace");
    await keys.type(" ");
    await says("<p>Welcome to the house Breakfast is at eight.Tea at four.</p>");
    await keys.press("Control+Backspace");
    await keys.press("Delete");
    await says("<p>Welcome to the reakfast is at eight.Tea at four.</p>");
    // What was erased, the space, and the join.
    for (let i = 0; i < 3; i++) await keys.press("Control+z");
    await says("<p>Welcome to the house</p><p>Breakfast is at eight.Tea at four.</p>");
    await keys.press("Control+Shift+z");
    await says("<p>Welcome to the houseBreakfast is at eight.Tea at four.</p>");
    await done();
  });

  it("Backspace and Delete take one letter as people see it", async () => {
    const { text, keys, says, done } = await open();
    await text.click();
    await keys.insertText("a👩‍👩‍👧‍👦b🇳🇴");
    await keys.press("Backspace");
    await says("<p>a👩‍👩‍👧‍👦b</p>");
    await keys.press("Home");
    await keys.press("Delete");
    await keys.press("Delete");
    await says("<p>b</p>");
    await done();
  });

  it("Markdown gives a line its form, and the first undo takes only that back", async () => {
    const { text, keys, says, done } = await open();
    await text.click();
    await keys.type("# Before you arrive");
    await keys.press("Enter");
    await keys.type("- Towels");
    await keys.press("Enter");
    await keys.press("Tab");
    await keys.type("Large");
    await keys.press("Enter");
    await keys.press("Enter");
    await keys.type("Boots");
    await keys.press("Enter");
    await keys.press("Enter");
    await keys.type("Ring **twice** or run `bell`, please");
    await says(
      "<h2>Before you arrive</h2><ul><li>Towels<ul><li>Large</li></ul></li><li>Boots</li></ul>" +
        "<p>Ring <strong>twice</strong> or run <code>bell</code>, please</p>",
    );
    await keys.press("Enter");
    await keys.type("1. ");
    await keys.press("Control+z");
    await keys.type("x");
    await eventually(async () => (await text.innerText()).trimEnd().endsWith("1. x"), "the sign is back");
    await done();
  });

  it("marks: by key, by tool, for what's typed next, and the tools follow the caret", async () => {
    const { text, keys, says, tool, focused, done } = await open();
    await text.click();
    await keys.type("The ");
    await keys.press("Control+b");
    await keys.type("loft");
    await keys.press("Control+b");
    await keys.type(" is free");
    await says("<p>The <strong>loft</strong> is free</p>");
    assert.equal(await tool("Bold").getAttribute("aria-pressed"), "false");
    for (let i = 0; i < 10; i++) await keys.press("ArrowLeft");
    await eventually(async () => (await tool("Bold").getAttribute("aria-pressed")) === "true", "bold is on");
    await keys.press("Control+a");
    await tool("Italic").click();
    assert.equal(await focused(), "anwyn-editor-text");
    await says("<p><em>The </em><strong><em>loft</em></strong><em> is free</em></p>");
    await keys.press("Alt+F10");
    await keys.press("ArrowRight");
    await keys.press("ArrowRight");
    await keys.press("Space");
    assert.equal(await focused(), "Bold");
    await says("<p><strong><em>The loft is free</em></strong></p>");
    await keys.press("Escape");
    assert.equal(await focused(), "anwyn-editor-text");
    await keys.type("x");
    await says("<p><strong><em>x</em></strong></p>");
    await done();
  });

  it("links: Control K, an address pasted over words, edit and remove", { skip: engine === "firefox" }, async () => {
    const { page, text, keys, says, paste, selected, focused, done } = await open();
    const panel = page.getByRole("dialog", { name: "Link" });
    await text.click();
    await keys.type("See the menu");
    for (let i = 0; i < 4; i++) await keys.press("Shift+ArrowLeft");
    await keys.press("Control+k");
    assert.equal(await focused(), "Address");
    await keys.type("not one");
    await keys.press("Enter");
    await panel.getByText("That isn't an address.").waitFor();
    await keys.press("Control+a");
    await keys.type("example.com/menu");
    await keys.press("Enter");
    await says('<p>See the <a href="https://example.com/menu">menu</a></p>');
    assert.equal(await focused(), "anwyn-editor-text");
    await keys.type(" today");
    await says('<p>See the <a href="https://example.com/menu">menu</a> today</p>');
    assert.equal(await panel.count(), 0);
    for (let i = 0; i < 8; i++) await keys.press("ArrowLeft");
    await panel.getByRole("link", { name: "example.com/menu" }).waitFor();
    await keys.press("Escape");
    assert.equal(await panel.count(), 0);
    await keys.press("ArrowLeft");
    assert.equal(await panel.count(), 0);
    for (let i = 0; i < 4; i++) await keys.press("ArrowLeft");
    for (let i = 0; i < 4; i++) await keys.press("ArrowRight");
    await panel.getByRole("button", { name: "Edit" }).click();
    assert.equal(await focused(), "Address");
    await keys.press("Escape");
    assert.equal(await focused(), "anwyn-editor-text");
    await keys.press("ArrowRight");
    await keys.press("Control+k");
    await keys.press("Control+a");
    await keys.press("Backspace");
    await keys.press("Enter");
    await says("<p>See the menu today</p>");
    await keys.press("Control+a");
    await paste({ "text/plain": "https://a.b/c" });
    await says('<p><a href="https://a.b/c">See the menu today</a></p>');
    await panel.count();
    await keys.press("End");
    await panel.getByRole("button", { name: "Remove link" }).click();
    await says("<p>See the menu today</p>");
    assert.equal(await focused(), "anwyn-editor-text");
    // The words keep their place while something is written before them.
    await keys.press("Control+Shift+ArrowLeft");
    assert.equal(await selected(), "today");
    await keys.press("Control+k");
    await keys.type("a.co");
    await text.locator("p").click({ position: { x: 1, y: 8 } });
    await keys.type("Do ");
    await panel.getByRole("button", { name: "Save" }).click();
    await says('<p>Do See the menu <a href="https://a.co">today</a></p>');
    await done();
  });

  it(
    "pastes through the sieve, copies and cuts clean HTML, and drops within itself",
    { skip: engine === "firefox" },
    async () => {
      const { page, text, keys, says, paste, done } = await open();
      await text.click();
      await paste({
        "text/html": `<b style="font-weight:normal"><h1 onclick="alert(1)">Hi</h1><p><span style="font-weight:700">Bold</span> <a href="javascript:alert(1)">x</a></p></b><script>alert(1)</script>`,
        "text/plain": "Hi",
      });
      await says("<h2>Hi</h2><p><strong>Bold</strong> x</p>");
      const cut = await text.evaluate((el) => {
        getSelection()?.selectAllChildren(el);
        const clipboardData = new DataTransfer();
        el.dispatchEvent(new ClipboardEvent("cut", { clipboardData, bubbles: true, cancelable: true }));
        return [clipboardData.getData("text/html"), clipboardData.getData("text/plain")];
      });
      assert.deepEqual(cut, ["<h2>Hi</h2><p><strong>Bold</strong> x</p>", "Hi\nBold x"]);
      await says("");
      await paste({ "text/html": cut[0], "text/plain": cut[1] });
      await says("<h2>Hi</h2><p><strong>Bold</strong> x</p>");
      await keys.type(" y z");
      // By hand: the word is taken, and put in front.
      const word = await page.evaluate(() => {
        const el = document.querySelector(".anwyn-editor-text strong");
        const box = el?.getBoundingClientRect();
        return box ? { x: box.left + 4, y: box.top + box.height / 2, end: box.right } : null;
      });
      assert.ok(word);
      await page.mouse.dblclick(word.x + 8, word.y);
      await page.mouse.move(word.x + 8, word.y);
      await page.mouse.down();
      await page.mouse.move(word.end + 30, word.y, { steps: 6 });
      await page.mouse.move(word.end + 60, word.y, { steps: 6 });
      await page.mouse.up();
      await eventually(
        async () => /<p> ?(&nbsp;)?x y z ?<strong>Bold<\/strong><\/p>/.test(await page.locator("#heard").innerText()),
        "it's moved",
      );
      await done();
    },
  );

  it("copies, cuts and pastes by the keys themselves", async () => {
    const { page, text, keys, says, done } = await open({ start: "<h2>Hi</h2><p>a <strong>b</strong></p>" });
    await text.click();
    await keys.press("Control+a");
    await keys.press("Control+x");
    await says("");
    await keys.press("Control+v");
    await says("<h2>Hi</h2><p>a <strong>b</strong></p>");
    await keys.press("Control+v");
    await says("<h2>Hi</h2><p>a <strong>b</strong>Hi</p><p>a <strong>b</strong></p>");
    await keys.press("Control+z");
    await keys.press("Control+z");
    await keys.press("Control+z");
    assert.equal(await text.innerHTML(), "<h2>Hi</h2><p>a <strong>b</strong></p>");
    assert.equal(await page.locator(".anwyn-editor-link").count(), 0);
    await done();
  });

  it("three presses take one paragraph and not the next", async () => {
    const { page, text, keys, says, done } = await open({ start: "<p>one two</p><h2>next</h2>" });
    await text.locator("p").click({ clickCount: 3, position: { x: 10, y: 10 } });
    await page.waitForTimeout(50);
    await keys.type("new");
    await says("<p>new</p><h2>next</h2>");
    // And only until the next key: the selection can go on into the next one.
    await text.locator("p").click({ clickCount: 3, position: { x: 10, y: 10 } });
    await keys.press("End");
    for (let i = 0; i < 4; i++) {
      await keys.press("Shift+ArrowRight");
      await page.waitForTimeout(30);
    }
    assert.equal(await page.evaluate(() => getSelection()?.focusNode?.textContent), "next");
    assert.equal(await page.evaluate(() => getSelection()?.anchorNode?.textContent), "new");
    await done();
  });

  it("the app may refuse a text or change it, and the caret stays", async () => {
    const strict = await open({ app: "strict", start: "<p>ab</p>" });
    await strict.text.click();
    await strict.keys.press("End");
    await strict.keys.press("ArrowLeft");
    await strict.keys.type("cxd");
    await strict.says("<p>acdb</p>");
    assert.equal(await strict.text.innerText(), "acdb");
    await strict.keys.press("Control+z");
    await strict.keys.press("Control+z");
    await strict.says("<p>ab</p>");
    await strict.done();
    const loud = await open({ app: "loud", start: "" });
    await loud.text.click();
    await loud.keys.type("a banana");
    await eventually(async () => (await loud.text.innerText()) === "A bAnAnA", "every one is changed");
    await loud.done();
  });

  it("an app that takes it later loses no letter and moves none", async () => {
    for (const late of [0, 20, 150, "transition"]) {
      const { text, keys, says, done } = await open({ app: "plain", late, start: "<p>Hi</p>" });
      await text.click();
      await keys.press("End");
      await keys.type(" abcdef", { delay: 40 });
      assert.equal(await text.innerText(), "Hi abcdef", String(late));
      await says("<p>Hi abcdef</p>");
      await new Promise((resolve) => setTimeout(resolve, 300));
      assert.equal(await text.innerText(), "Hi abcdef", String(late));
      for (let i = 0; i < 4; i++) await keys.press("Control+z");
      await says("<p>Hi</p>");
      await done();
    }
  });

  it("when the app changes the text, the caret stays with its words and undo works", async () => {
    const above = await open({ app: "plain", start: "<p>Hello world</p>" });
    // As from elsewhere: it doesn't take the focus.
    const put = (): Promise<void> => above.page.getByText("Put above").evaluate((el: HTMLElement) => el.click());
    await above.text.click();
    await above.keys.press("Home");
    for (let i = 0; i < 5; i++) await above.keys.press("ArrowRight");
    await above.keys.type("X");
    await put();
    await above.keys.type("Y");
    await above.says("<p>Intro</p><p>HelloXY world</p>");
    await above.keys.press("Control+z");
    await above.says("<p>Intro</p><p>HelloX world</p>");
    await above.keys.press("Control+z");
    await above.says("<p>HelloX world</p>");
    await above.done();
    const good = await open({ app: "good", start: "<p>Hi</p>" });
    await good.text.click();
    await good.keys.press("End");
    await good.keys.type(" bad day", { delay: 20 });
    await eventually(async () => (await good.text.innerText()) === "Hi good day", "it's good");
    await good.done();
  });

  it("a form gets the HTML, can't be sent without it, and gives back the first", async () => {
    const { page, text, keys, focused, done } = await open({ required: true, start: "" });
    await page.getByRole("button", { name: "Send" }).click();
    assert.equal(await focused(), "anwyn-editor-text");
    assert.equal(await page.locator("#sent").innerText(), "");
    await page.getByText("Please write something.").waitFor();
    assert.equal(await text.getAttribute("aria-invalid"), "true");
    await text.click();
    await keys.type("Hi");
    await page.getByRole("button", { name: "Send" }).click();
    assert.equal(await page.locator("#sent").innerText(), '["<p>Hi</p>"]');
    await page.getByRole("button", { name: "Start again" }).click();
    await eventually(async () => (await text.innerText()).trim() === "", "it's empty again");
    await done();
  });

  it("no more than maxLength, by key or by paste", { skip: engine === "firefox" }, async () => {
    const { page, text, keys, says, paste, done } = await open({ maxLength: 8 });
    await text.click();
    await keys.type("123456789");
    await says("<p>12345678</p>");
    await keys.press("Backspace");
    await keys.press("Backspace");
    await paste({ "text/plain": "abc" });
    await says("<p>123456ab</p>");
    await page.getByText("There was no room for all of it.").waitFor();
    await done();
  });

  it("locked by a fieldset or read only it can't be changed", async () => {
    const off = await open({ disabled: true, start: "<p>a</p>" });
    assert.equal(await off.text.getAttribute("contenteditable"), "false");
    await off.done();
    const read = await open({ readOnly: true, start: '<p>a <a href="#x">b</a></p>' });
    await read.text.focus();
    await read.keys.type("x");
    await read.paste({ "text/plain": "y" });
    assert.equal(await read.text.innerText(), "a b");
    assert.equal(await read.page.getByRole("toolbar").count(), 0);
    await read.done();
  });

  it(
    "words that are composed, over marks, over blocks and in an empty line",
    { skip: engine !== "chrome" },
    async () => {
      const { page, text, keys, says, done } = await open();
      const cdp = await page.context().newCDPSession(page);
      const compose = async (...steps: string[]): Promise<void> => {
        for (const step of steps) {
          await cdp.send("Input.imeSetComposition", {
            text: step,
            selectionStart: step.length,
            selectionEnd: step.length,
          });
        }
        await cdp.send("Input.insertText", { text: steps[steps.length - 1] });
      };
      await text.click();
      await compose("k", "か", "かn", "かな");
      await says("<p>かな</p>");
      await keys.press("Control+b");
      await compose("n", "に");
      await says("<p>かな<strong>に</strong></p>");
      await keys.press("Control+z");
      await says("<p>かな</p>");
      // Bold is on again, as it was before that.
      await keys.press("Control+b");
      await keys.press("Enter");
      await compose("a", "あ");
      await keys.press("Enter");
      await keys.type("end");
      await says("<p>かな</p><p>あ</p><p>end</p>");
      // From the middle of the first to the middle of the last.
      await keys.press("ArrowLeft");
      await keys.press("ArrowLeft");
      for (let i = 0; i < 5; i++) await keys.press("Shift+ArrowLeft");
      await compose("m", "み");
      await says("<p>かみnd</p>");
      assert.equal(await text.locator("p").count(), 1);
      await keys.type("!");
      await says("<p>かみ!nd</p>");
      await keys.press("Control+z");
      await keys.press("Control+z");
      await says("<p>かな</p><p>あ</p><p>end</p>");
      await done();
    },
  );

  it("what the app does while a word is composed waits for its end", { skip: engine !== "chrome" }, async () => {
    for (const [name, want] of [
      ["Put above", "Intro\n\nab"],
      ["Start again", "ab"],
    ]) {
      for (const end of ["日本", ""]) {
        const { page, text, keys, done } = await open({
          app: name === "Put above" ? "plain" : undefined,
          start: "<p>ab</p>",
        });
        const cdp = await page.context().newCDPSession(page);
        const compose = (word: string) =>
          cdp.send("Input.imeSetComposition", { text: word, selectionStart: word.length, selectionEnd: word.length });
        await text.click();
        await keys.press("End");
        await compose("に");
        await page.getByText(name).evaluate((el: HTMLElement) => el.click());
        assert.equal(await text.innerText(), "abに");
        await (end ? cdp.send("Input.insertText", { text: end }) : compose(""));
        const whole = name === "Put above" ? "Intro\n\nabに" : want;
        await eventually(async () => (await text.innerText()) === whole, `${name} ${end}`, 2000);
        await done();
      }
    }
  });

  it("what else writes in the page is taken in or put right", async () => {
    const { page, text, keys, says, done } = await open({ start: "<p>teh <strong>cat</strong></p>" });
    await text.click();
    // As a phone does that can't be stopped.
    await text.evaluate((el) => {
      const node = el.querySelector("p")?.firstChild as Text;
      node.data = "the ";
      getSelection()?.collapse(node, 4);
      el.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertReplacementText" }));
    });
    await says("<p>the <strong>cat</strong></p>");
    await page.evaluate(() => {
      const el = document.querySelector(".anwyn-editor-text p");
      el?.append(document.createElement("font"));
      el?.insertAdjacentHTML("afterend", "<div><i></i></div>");
    });
    await keys.press("End");
    await keys.press("Control+i");
    await keys.type("s");
    await says("<p>the <strong>cat<em>s</em></strong></p>");
    assert.equal(await text.innerHTML(), "<p>the <strong>cat<em>s</em></strong></p>");
    await done();
  });

  it("the bubble stands over what's selected, and keys can go there and back", async () => {
    const { page, text, keys, heard, focused, done } = await open({ tools: "bubble", start: "<p>one two</p>" });
    const bar = page.getByRole("toolbar");
    assert.equal(await bar.count(), 0);
    await text.locator("p").dblclick({ position: { x: 8, y: 10 } });
    await bar.waitFor();
    const [mine, word] = await Promise.all([bar.boundingBox(), text.locator("p").boundingBox()]);
    assert.ok(mine && word && mine.x >= 7, JSON.stringify({ mine, word }));
    await keys.press("Alt+F10");
    await keys.press("ArrowRight");
    await keys.press("ArrowRight");
    assert.equal(await focused(), "Bold");
    await keys.press("Enter");
    // Two presses take the space after a word too, on Windows.
    await eventually(async () => /<strong>one ?<\/strong> ?two/.test(await heard()), "it's bold");
    await keys.press("Escape");
    assert.equal(await focused(), "anwyn-editor-text");
    await keys.press("ArrowRight");
    await eventually(async () => (await bar.count()) === 0, "it's gone");
    await done();
  });

  it(
    "on a phone the tools are at the foot of what can be seen, and a finger keeps the focus in the text",
    { skip: engine === "firefox" },
    async () => {
      const { page, text, tool, focused, says, keys, done } = await open({ long: true }, { width: 358, isPhone: true });
      await text.tap();
      const bar = page.getByRole("toolbar");
      await eventually(async () => {
        const box = await bar.boundingBox();
        return box !== null && Math.abs(box.y + box.height - 640) < 2 && box.width === 390;
      }, "it's at the foot");
      await tool("Bold").tap();
      assert.equal(await focused(), "anwyn-editor-text");
      await keys.type("Hi");
      await says("<p><strong>Hi</strong></p>");
      // The line being written stays above them.
      for (let i = 0; i < 24; i++) await keys.press("Enter");
      const [line, box] = await Promise.all([text.locator("p").last().boundingBox(), bar.boundingBox()]);
      assert.ok(line && box && line.y + line.height <= box.y, JSON.stringify({ line, box }));
      await done();
    },
  );

  it("in a dialog, Escape sends away its own panel first", async () => {
    const { page, text, keys, done } = await open({ dialog: true, start: '<p><a href="https://a.b/">ab</a></p>' });
    await text.focus();
    await keys.press("Home");
    await keys.press("ArrowRight");
    const panel = page.getByRole("dialog", { name: "Link" });
    await panel.waitFor();
    await keys.press("Escape");
    await eventually(async () => (await panel.count()) === 0, "the panel is gone");
    assert.equal(await page.getByRole("dialog", { name: "Letter" }).count(), 1);
    await done();
  });
});
