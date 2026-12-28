import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser } from "playwright-core";
import { launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const gap = (): number => {
  const box = document.querySelector(".anwyn-chat-scroller");
  return box ? box.scrollHeight - box.scrollTop - box.clientHeight : -1;
};

describe("chat in a real browser", () => {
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

  const open = async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "chat");
    return { page, errors };
  };

  it("grows by the line, and Enter sends", async () => {
    const { page, errors } = await open();
    const field = page.getByRole("textbox", { name: "Message" });
    await field.hover();
    await field.click();
    const low = await field.evaluate((el: HTMLElement) => el.offsetHeight);
    await page.keyboard.type("One");
    await page.keyboard.press("Shift+Enter");
    await page.keyboard.type("Two");
    await page.waitForFunction((was) => (document.querySelector("textarea")?.offsetHeight ?? 0) > was + 15, low);
    await page.keyboard.press("Enter");
    assert.equal(await field.inputValue(), "");
    await page.waitForFunction(() => document.querySelectorAll('[data-from="me"]').length === 1);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("glides the older messages up when one is sent, and keeps its length", async () => {
    const { page, errors } = await open();
    await page.getByRole("textbox", { name: "Message" }).fill("Any ferries?");
    // Read in the moment it's added, before anything has been drawn.
    const seen = await page.evaluate(
      () =>
        new Promise<{ before: number; after: number; longer: number }>((resolve) => {
          const box = document.querySelector(".anwyn-chat-scroller") as HTMLElement;
          const old = box.querySelector('[data-id="11"]') as HTMLElement;
          const before = old.getBoundingClientRect().top;
          new MutationObserver((_, watch) => {
            watch.disconnect();
            const list = box.firstElementChild as HTMLElement;
            resolve({
              before,
              after: old.getBoundingClientRect().top,
              longer: box.scrollHeight - list.offsetHeight,
            });
          }).observe(box, { childList: true, subtree: true });
          (document.querySelector(".anwyn-chat-send") as HTMLElement).click();
        }),
    );
    assert.ok(Math.abs(seen.after - seen.before) < 2, `it jumped: ${JSON.stringify(seen)}`);
    assert.ok(seen.longer <= 1, `the conversation got longer: ${JSON.stringify(seen)}`);
    await page.waitForFunction(() => document.getAnimations().length === 0);
    assert.ok((await page.evaluate(gap)) <= 1);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("lets go when the reader scrolls up, and goes back to the end", async () => {
    const { page, errors } = await open();
    assert.ok((await page.evaluate(gap)) <= 1);
    await page.locator(".anwyn-chat-scroller").hover();
    await page.mouse.wheel(0, -150);
    const button = page.getByRole("button", { name: "To the end" });
    await button.hover();
    await button.click();
    await page.waitForFunction(() => !document.querySelector(".anwyn-chat-end"));
    // It glides there, and stays.
    await page.waitForFunction(() => {
      const box = document.querySelector(".anwyn-chat-scroller");
      return box !== null && box.scrollHeight - box.scrollTop - box.clientHeight <= 1;
    });
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
