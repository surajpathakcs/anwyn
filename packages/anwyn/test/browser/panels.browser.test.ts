import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const GAP = 8;
const CLOSED = 80;
const WIDE = 900;
const OPEN = WIDE - 4 * (CLOSED + GAP);

interface Frame {
  /** The width of each panel. */
  panels: number[];
  /** The width of each photo as drawn. */
  photos: number[];
  /** How far the panels and their gaps are from filling the row exactly, at worst. */
  off: number;
}

/** Looks at the panels in every frame of the next `ms` milliseconds. */
function film(page: Page, ms: number): Promise<Frame[]> {
  return page.evaluate(
    ([time, gap]) =>
      new Promise<Frame[]>((resolve) => {
        const frames: Frame[] = [];
        const root = document.querySelector(".anwyn-panels");
        const end = performance.now() + time;
        const look = (): void => {
          const row = root?.getBoundingClientRect();
          const boxes = [...document.querySelectorAll(".anwyn-panels-panel")].map((el) => el.getBoundingClientRect());
          const photos = [...document.querySelectorAll(".anwyn-panels-panel > img")].map(
            (el) => el.getBoundingClientRect().width,
          );
          let edge = (row?.left ?? NaN) - gap;
          const misses = boxes.map((box) => {
            const miss = Math.abs(box.left - edge - gap);
            edge = box.right;
            return miss;
          });
          const off = Math.max(...misses, Math.abs((row?.right ?? NaN) - edge));
          frames.push({ panels: boxes.map((box) => box.width), photos, off });
          if (performance.now() < end) requestAnimationFrame(look);
          else resolve(frames);
        };
        look();
      }),
    [ms, GAP] as const,
  );
}

describe("panels in a real browser", () => {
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

  async function open(
    width: number,
    { reducedMotion, ...props }: { reducedMotion?: boolean; openOn?: "point" | "press" } = {},
  ): Promise<{ page: Page; errors: () => string[] }> {
    const page = await browser.newPage({ viewport: { width: 1000, height: 800 } });
    const errors = watchErrors(page);
    await openHarness(page, server.url, { reducedMotion });
    await mount(page, "panels", props, { width });
    return { page, errors };
  }

  const panel = (page: Page, index: number) => page.locator(".anwyn-panels-panel").nth(index);
  const middle = async (page: Page, index: number): Promise<{ x: number; y: number }> => {
    await panel(page, index).scrollIntoViewIfNeeded();
    const box = await panel(page, index).boundingBox();
    assert.ok(box);
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const pointAt = async (page: Page, index: number): Promise<void> => {
    const { x, y } = await middle(page, index);
    await page.mouse.move(x, y);
  };
  /** Waits until this panel alone is open, has its full size and nothing moves any more. */
  const settled = (page: Page, index: number, side: "width" | "height", size: number): Promise<void> =>
    eventually(
      () =>
        page.evaluate(
          ([i, s, full]) => {
            const panels = [...document.querySelectorAll(".anwyn-panels-panel")];
            const moving = document.querySelector(".anwyn-panels")?.getAnimations({ subtree: true }) ?? [];
            return (
              panels.every((el, at) => el.hasAttribute("data-open") === (at === i)) &&
              Math.abs(panels[i].getBoundingClientRect()[s] - full) < 1 &&
              moving.every((animation) => animation.playState !== "running")
            );
          },
          [index, side, size] as const,
        ),
      `panel ${index + 1} open at a ${side} of ${size}`,
    );
  const settledWide = (page: Page, index: number): Promise<void> => settled(page, index, "width", OPEN);

  /** Every frame fills the row, and no photo ever changes size. */
  const holds = (frames: Frame[]): void => {
    for (const { off, photos } of frames) {
      assert.ok(off < 1, `the row is off by ${off}`);
      photos.forEach((width, i) => {
        assert.ok(width > 0 && Math.abs(width - frames[0].photos[i]) < 0.5, `photo ${i + 1} went to ${width}`);
      });
    }
  };
  const between = (width: number): boolean => width > CLOSED + 5 && width < OPEN - 5;

  it("opens under a resting mouse like a window: the row stays full and the photos keep their size", async () => {
    const { page, errors } = await open(WIDE);
    await settledWide(page, 0);
    for (const index of [2, 4, 1]) {
      const filming = film(page, 1500);
      await pointAt(page, index);
      const frames = await filming;
      await settledWide(page, index);
      holds([...frames, ...(await film(page, 0))]);
      assert.ok(
        frames.some(({ panels }) => between(panels[index])),
        "it moved there",
      );
      assert.ok(await panel(page, index).evaluate((el) => el.matches(":hover")), "still under the mouse");
    }
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("keeps the row full when it turns back mid way", async () => {
    const { page, errors } = await open(WIDE);
    await settledWide(page, 0);
    const first = await panel(page, 0).boundingBox();
    assert.ok(first);
    const filming = film(page, 2500);
    await pointAt(page, 3);
    await page.waitForFunction((least) => {
      const fourth = document.querySelectorAll(".anwyn-panels-panel")[3];
      return fourth.getBoundingClientRect().width > least;
    }, CLOSED + 40);
    await page.mouse.move(first.x + 20, first.y + first.height / 2);
    const frames = await filming;
    await settledWide(page, 0);
    holds([...frames, ...(await film(page, 0))]);
    assert.ok(frames.some(({ panels }) => between(panels[3])));
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("lets Tab into the open panel's link and into no other", async () => {
    const { page, errors } = await open(WIDE);
    await settledWide(page, 0);
    const focused = (): Promise<string | null> =>
      page.evaluate(() => {
        const at = document.activeElement;
        return at?.closest(".anwyn-panels") ? at.textContent : null;
      });
    const walk = async (): Promise<(string | null)[]> => {
      const seen: (string | null)[] = [];
      for (let i = 0; i < 6; i++) {
        await page.keyboard.press("Tab");
        seen.push(await focused());
      }
      return seen;
    };
    assert.deepEqual(await walk(), ["One", "More on One", "Two", "Three", "Four", "Five"]);
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    assert.equal(await focused(), "Three");
    assert.ok(await panel(page, 0).evaluate((el) => el.hasAttribute("data-open")));
    await page.keyboard.press("Enter");
    await settledWide(page, 2);
    await page.keyboard.press("Tab");
    assert.equal(await focused(), "More on Three");
    await page.keyboard.press("Tab");
    assert.equal(await focused(), "Four");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("lies in rows when narrow, and opens downwards by a press", async () => {
    const { page, errors } = await open(360, { openOn: "press" });
    await settled(page, 0, "height", 320);
    const stacked = async (): Promise<void> => {
      const { rows, over } = await page.evaluate(() => {
        const root = document.querySelector(".anwyn-panels");
        return {
          rows: [...document.querySelectorAll(".anwyn-panels-panel")].map((el) => {
            const { left, top, bottom, width } = el.getBoundingClientRect();
            return { left, top, bottom, width };
          }),
          over: root ? root.scrollWidth - root.clientWidth : NaN,
        };
      });
      assert.equal(rows.length, 5);
      assert.ok(over <= 0, `${over} too wide`);
      rows.forEach((row, i) => {
        assert.ok(Math.abs(row.width - 360) < 1 && Math.abs(row.left - rows[0].left) < 1);
        if (i > 0) assert.ok(Math.abs(row.top - rows[i - 1].bottom - GAP) < 1);
      });
    };
    await stacked();
    const { x, y } = await middle(page, 3);
    await page.mouse.click(x, y);
    await settled(page, 3, "height", 320);
    await stacked();
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("opens at once with reduced motion", async () => {
    const { page, errors } = await open(WIDE, { reducedMotion: true });
    await settledWide(page, 0);
    const filming = film(page, 1000);
    await pointAt(page, 2);
    const frames = await filming;
    await settledWide(page, 2);
    holds(frames);
    assert.ok(!frames.some(({ panels }) => between(panels[2])), "nothing in between");
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
