import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("markdown in a real browser", () => {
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
    width = 480,
  ): Promise<{ page: Page; done: () => Promise<void> }> => {
    const page = await browser.newPage({ viewport: { width: Math.max(width, 400), height: 800 } });
    const errors = watchErrors(page);
    const asked: string[] = [];
    page.on("request", (request) => asked.push(request.url()));
    await openHarness(page, server.url);
    await page.evaluate(() => {
      const seen: string[] = [];
      (window as unknown as { __seen: string[] }).__seen = seen;
      const note = (): void => {
        const el = document.querySelector(".anwyn-markdown");
        if (el) seen.push((el as HTMLElement).innerText);
        requestAnimationFrame(note);
      };
      note();
    });
    await mount(page, "markdown", props, { width });
    return {
      page,
      done: async () => {
        assert.deepEqual(errors(), []);
        assert.ok(!asked.some((url) => url.includes("evil")), "asked for a picture nobody allowed");
        await page.close();
      },
    };
  };
  const finished = (page: Page): Promise<unknown> =>
    page.waitForFunction(() => {
      const el = document.querySelector(".anwyn-markdown");
      return el && !el.hasAttribute("aria-busy") && el.textContent.includes("all");
    });

  it("never shows a raw symbol while it arrives, and keeps what's already there", async () => {
    const { page, done } = await open({ every: 25 });
    await page.locator(".anwyn-markdown h4").waitFor();
    await page.locator(".anwyn-markdown h4").evaluate((el) => el.setAttribute("data-same", ""));
    await finished(page);
    const seen = await page.evaluate(() => (window as unknown as { __seen: string[] }).__seen);
    const raw = seen.filter((text) => /\*\*|\*B|\]\(|\| ?:?-|^#|```|!\[|https:/m.test(text));
    assert.deepEqual(raw.slice(0, 3), []);
    assert.ok(new Set(seen).size > 20, "it came at once");
    assert.equal(await page.locator("h4[data-same]").count(), 1);
    assert.equal(await page.locator(".anwyn-markdown table tbody tr").count(), 2);
    assert.equal(await page.locator(".anwyn-markdown li ul li").count(), 1);
    const gaps = await page.evaluate(() => {
      const parts = [...(document.querySelector(".anwyn-markdown")?.children ?? [])].map((el) =>
        el.getBoundingClientRect(),
      );
      return parts.slice(1).map((box, i) => box.top - parts[i].bottom);
    });
    assert.ok(
      gaps.every((gap) => gap >= 7.5 && gap < 40),
      `the space between parts is ${gaps.join(", ")}`,
    );
    await done();
  });

  it("follows the end of a conversation, and is read out once, whole", async () => {
    const { page, done } = await open({ inChat: true, every: 10 }, 360);
    await finished(page);
    await page.waitForFunction(() => {
      const box = document.querySelector(".anwyn-chat-scroller");
      return box && box.scrollHeight - box.scrollTop - box.clientHeight < 2;
    });
    const said = page.locator('.anwyn-chat [aria-live="polite"] p');
    await said.first().waitFor({ state: "attached" });
    assert.equal(await said.count(), 1);
    const text = (await said.textContent()) ?? "";
    assert.match(text, /Two rooms are free .*Loft.*That's all\.$/s);
    assert.ok(!text.includes("Copy"));
    await done();
  });

  it("scrolls a wide table and code by themselves, reached by keyboard", async () => {
    const { page, done } = await open({ whole: true }, 320);
    assert.ok(await page.locator(".anwyn-markdown").evaluate((el) => el.scrollWidth <= el.clientWidth));
    for (const part of ["pre", ".anwyn-markdown-table"]) {
      const box = page.locator(`.anwyn-markdown ${part}`);
      await page.waitForFunction(
        (p) => document.querySelector(`.anwyn-markdown ${p}`)?.getAttribute("tabindex") === "0",
        part,
      );
      assert.ok(await box.evaluate((el) => el.scrollWidth > el.clientWidth + 5));
      assert.ok(await box.getAttribute("aria-label"));
    }
    await done();
  });
});
