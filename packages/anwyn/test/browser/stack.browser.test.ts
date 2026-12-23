import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { launch, mount, openHarness, untilAsleep, watchErrors } from "./helpers";
import { startServer } from "./server";

/** Each card's top edge and how wide it looks. */
const cards = (page: Page): Promise<{ top: number; width: number }[]> =>
  page.locator(".anwyn-stack-card").evaluateAll((all) =>
    all.map((card) => {
      const { top, width } = card.getBoundingClientRect();
      return { top, width };
    }),
  );

describe("stack in a real browser", () => {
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

  const open = async (reducedMotion = false): Promise<Page> => {
    const page = await browser.newPage({ viewport: { width: 700, height: 600 } });
    await openHarness(page, server.url, { reducedMotion });
    await mount(page, "stack", undefined, { scrollIntoView: false });
    return page;
  };
  const toEnd = async (page: Page): Promise<void> => {
    await page.mouse.move(350, 300);
    // Until the last card has stopped, three steps below the first.
    for (let i = 0; i < 60 && (await cards(page))[3].top > 77; i++) {
      await page.mouse.wheel(0, 60);
      await page.waitForTimeout(60);
    }
    await untilAsleep(page);
  };

  it("piles up: each card a step below the one before, and smaller the deeper it lies", async () => {
    const page = await open();
    const errors = watchErrors(page);
    await toEnd(page);
    const at = await cards(page);
    for (let i = 1; i < 4; i++) {
      assert.ok(Math.abs(at[i].top - at[i - 1].top - 12) < 1.5, `step ${at[i].top - at[i - 1].top}`);
      assert.ok(at[i].width > at[i - 1].width + 10, `width ${at[i].width} over ${at[i - 1].width}`);
    }
    assert.ok(Math.abs(at[2].width / at[3].width - 0.94) < 0.005);
    assert.ok(Math.abs(at[0].width / at[3].width - 0.94 ** 3) < 0.01);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("keyboard focus in a covered card brings it back into sight", async () => {
    const page = await open();
    await toEnd(page);
    await page.getByRole("button", { name: "Gable" }).focus();
    for (let i = 0; i < 3; i++) await page.keyboard.press("Shift+Tab");
    await page.waitForFunction(() => {
      const button = document.activeElement;
      if (button?.textContent !== "Loft") return false;
      const box = button.getBoundingClientRect();
      return document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2) === button;
    });
    await page.close();
  });

  it("reduced motion: still piles, nothing shrinks", async () => {
    const page = await open(true);
    await toEnd(page);
    const at = await cards(page);
    assert.ok(at.every((card) => Math.abs(card.width - at[3].width) < 0.5));
    assert.ok(Math.abs(at[1].top - at[0].top - 12) < 1.5);
    await page.close();
  });
});
