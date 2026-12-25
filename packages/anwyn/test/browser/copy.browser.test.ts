import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { engine, eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const LINK = "https://house.example/keys/loft/arrival-after-dark/9f3a2c";
const piece = (page: Page, id: string) => page.getByTestId(id);
const copied = (page: Page, id: string) =>
  eventually(async () => (await piece(page, id).getByRole("status").textContent()) === "Copied", `${id} copied`);
const onBoard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());

describe("copy in a real browser", () => {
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

  const open = async (allowed: boolean, options: Parameters<Browser["newContext"]>[0] = {}) => {
    const context = await browser.newContext(options);
    if (allowed && engine === "chrome") await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const page = await context.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "copy");
    return { context, page, errors };
  };

  it(
    "copies what it shows and what has to be fetched, without changing width",
    { skip: engine !== "chrome" },
    async () => {
      const { context, page, errors } = await open(true);
      await piece(page, "link").getByRole("button").click();
      await copied(page, "link");
      assert.equal(await onBoard(page), LINK);
      const code = piece(page, "code").getByRole("button");
      const width = (await code.boundingBox())?.width;
      await code.click();
      await copied(page, "code");
      assert.equal(await onBoard(page), "LOFT-2027");
      assert.equal((await code.boundingBox())?.width, width);
      await piece(page, "lost").getByRole("button").click();
      await piece(page, "lost").getByText("Couldn't get it").first().waitFor();
      assert.deepEqual(errors(), []);
      await context.close();
    },
  );

  it("still copies on a page without a clipboard, and keeps the focus", async () => {
    const { context, page } = await open(true);
    await page.evaluate(() => {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
      document.addEventListener(
        "copy",
        () =>
          ((window as unknown as { took: string }).took =
            String(getSelection()) || (document.activeElement as HTMLTextAreaElement).value),
      );
    });
    const button = piece(page, "link").getByRole("button");
    await button.focus();
    await page.keyboard.press("Enter");
    await copied(page, "link");
    assert.equal(await page.evaluate(() => (window as unknown as { took: string }).took), LINK);
    assert.equal(await button.evaluate((el) => el === document.activeElement), true);
    await piece(page, "code").getByRole("button").click();
    await copied(page, "code");
    await context.close();
  });

  it("selects the text when nothing will copy it, on a phone, right to left", async () => {
    const { context, page, errors } = await open(false, {
      viewport: { width: 320, height: 500 },
      hasTouch: true,
      isMobile: true,
      reducedMotion: "reduce",
    });
    await page.evaluate(() => {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
      document.execCommand = () => false;
    });
    await mount(page, "copy", { dir: "rtl" });
    // Safari counts the unseen words for screen readers, a pixel wide, at the right of what runs right to left.
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    const pill = await piece(page, "link").boundingBox();
    assert.ok(pill && pill.x >= 0 && pill.x + pill.width <= 320.5, JSON.stringify(pill));
    const button = piece(page, "link").getByRole("button");
    assert.ok(((await button.boundingBox())?.height ?? 0) >= 44);
    await button.tap();
    const area = page.getByRole("textbox");
    await area.waitFor();
    assert.equal(
      await area.evaluate((el: HTMLTextAreaElement) => el.value.slice(el.selectionStart, el.selectionEnd)),
      LINK,
    );
    const box = await area.boundingBox();
    assert.ok(box && box.x >= 0 && box.x + box.width <= 320);
    await page.keyboard.press("Escape");
    await area.waitFor({ state: "detached" });
    assert.equal(await button.evaluate((el) => el === document.activeElement), true);
    // A tap on the bare page closes it too, and the button has the focus.
    await button.tap();
    await area.waitFor();
    await page.touchscreen.tap(160, 480);
    await area.waitFor({ state: "detached" });
    assert.equal(await button.evaluate((el) => el === document.activeElement), true);
    assert.deepEqual(errors(), []);
    await context.close();
  });

  it("keeps the focus when the value changes under the text laid out to be copied", async () => {
    const { context, page, errors } = await open(false);
    await page.evaluate(() => {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
      document.execCommand = () => false;
    });
    const button = piece(page, "room").getByRole("button");
    await button.click();
    await page.getByRole("textbox").waitFor();
    await page.evaluate(() => window.dispatchEvent(new Event("rename")));
    await page.getByRole("textbox").waitFor({ state: "detached" });
    await page.waitForTimeout(50);
    assert.equal(await button.evaluate((el) => el === document.activeElement), true);
    assert.deepEqual(errors(), []);
    await context.close();
  });
});
