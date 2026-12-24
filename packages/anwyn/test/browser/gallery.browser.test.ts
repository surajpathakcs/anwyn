import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

/** Waits until nothing is travelling, then lists what's wrong with the wall. */
async function atRest(page: Page): Promise<string[]> {
  await page.waitForFunction(() =>
    document
      .querySelector(".anwyn-gallery-wall")
      ?.getAnimations({ subtree: true })
      .every((a) => a.playState === "finished"),
  );
  return page.evaluate(() => {
    const wall = document.querySelector(".anwyn-gallery-wall")?.getBoundingClientRect();
    const boxes = [...document.querySelectorAll(".anwyn-gallery-tile:not([data-anwyn-off])")].map((el) =>
      el.getBoundingClientRect(),
    );
    const wrong: string[] = [];
    boxes.forEach((a, i) => {
      if (!wall || a.left < wall.left - 1 || a.right > wall.right + 1 || a.bottom > wall.bottom + 1)
        wrong.push(`${String(i)} spills`);
      boxes.slice(i + 1).forEach((b) => {
        if (a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5)
          wrong.push(`${String(i)} overlaps`);
      });
    });
    return wrong;
  });
}

describe("gallery in a real browser", () => {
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

  for (const layout of ["rows", "columns"]) {
    it(`${layout}: rests without overlaps, after changes of mind too`, async () => {
      const page = await browser.newPage();
      const errors = watchErrors(page);
      await openHarness(page, server.url);
      await mount(page, "gallery", { layout });
      assert.deepEqual(await atRest(page), []);
      for (const name of [/Water/, /Hills/, /All/, /Water/]) {
        const chip = page.getByRole("radio", { name });
        await chip.hover();
        await chip.click();
        // Midway.
        await page.waitForTimeout(150);
      }
      assert.deepEqual(await atRest(page), []);
      assert.equal(await page.getByRole("button", { name: /^Open/ }).count(), 4);
      assert.equal(await page.getByRole("status").textContent(), "4 photos");
      assert.deepEqual(errors(), []);
      await page.close();
    });
  }

  it("is laid out afresh at a narrow width, and walked with the keys", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "gallery", {}, { width: 320 });
    assert.deepEqual(await atRest(page), []);
    const first = page.getByRole("button", { name: "Open Photo 1", exact: true });
    await first.hover();
    await first.click();
    await page.keyboard.press("ArrowDown");
    const [from, to] = await page.evaluate(() => [
      document.querySelector("button.anwyn-gallery-frame")?.getBoundingClientRect().top ?? 0,
      document.activeElement?.getBoundingClientRect().top ?? 0,
    ]);
    assert.ok(to > from);
    await page.close();
  });
});
