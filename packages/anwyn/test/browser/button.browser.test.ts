import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, framesDuring, launch, mount, openHarness, untilAsleep, watchErrors } from "./helpers";
import { startServer } from "./server";

const size = (page: Page): Promise<string> =>
  page.locator(".anwyn-button").evaluate((el: HTMLElement) => `${el.offsetWidth}x${el.offsetHeight}`);
const running = (page: Page): Promise<number> =>
  page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);

describe("button in a real browser", () => {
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

  it("keeps its size in every status, and rests once the result has shown", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    const sizes = new Set<string>();
    for (const status of ["idle", "busy", "done", "failed"]) {
      await mount(page, "button", { status, children: "Save changes" });
      sizes.add(await size(page));
      const mark = page.locator(".anwyn-button-mark");
      await page.waitForFunction(
        ([s]) => {
          const el = document.querySelector(".anwyn-button-mark");
          return el !== null && getComputedStyle(el).opacity === (s === "idle" ? "0" : "1");
        },
        [status],
      );
      assert.equal(await mark.count(), 1);
    }
    assert.equal(sizes.size, 1);
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));
    assert.equal(await framesDuring(page, 300), 0);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("nothing moves with reduced motion", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url, { reducedMotion: true });
    await mount(page, "button", { status: "busy", children: "Save changes" });
    assert.equal(await running(page), 0);
    assert.equal(await page.locator(".anwyn-button-mark").evaluate((el) => getComputedStyle(el).opacity), "1");
    await page.close();
  });

  it("turns light in the dark", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url, { dark: true });
    await mount(page, "button", { children: "Save changes" });
    assert.equal(await page.locator(".anwyn-button").evaluate((el) => getComputedStyle(el).color), "rgb(23, 23, 23)");
    await page.close();
  });

  const open = async (name: string, props: Record<string, unknown>): Promise<Page> => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, name, props);
    return page;
  };
  const middle = async (page: Page, selector: string): Promise<{ x: number; y: number; width: number }> => {
    const box = await page.locator(selector).boundingBox();
    assert.ok(box);
    return { x: box.x + box.width / 2, y: box.y + box.height / 2, width: box.width };
  };

  it("roll: floods and rolls without changing size", async () => {
    const page = await open("roll-button", { children: "Start a project" });
    const before = await size(page);
    await page.locator(".anwyn-button").hover();
    await page.waitForFunction(() =>
      getComputedStyle(document.querySelector(".anwyn-button-flood") as Element).clipPath.startsWith("circle(150%"),
    );
    assert.equal(await size(page), before);
    await page.close();
  });

  it("magnetic: leans to the mouse, swings back and sleeps", async () => {
    const page = await open("magnetic-button", { children: "Get in touch" });
    const at = await middle(page, ".anwyn-button");
    await page.mouse.move(at.x + 40, at.y);
    await page.waitForFunction(
      () => {
        // A quarter of 40. Engines round the mouse's place to a pixel in their own ways.
        const lean = document
          .querySelector<HTMLElement>(".anwyn-button")
          ?.style.getPropertyValue("--anwyn-button-lean-x");
        return Math.abs(Number.parseFloat(lean ?? "") - 10) < 0.3;
      },
      undefined,
      { polling: 20 },
    );
    await page.mouse.move(at.x + 400, at.y);
    await page.waitForFunction(
      () =>
        document.querySelector<HTMLElement>(".anwyn-button")?.style.getPropertyValue("--anwyn-button-lean-x") ===
        "0.00px",
    );
    await untilAsleep(page);
    await page.close();
  });

  it("expand: opens to its words' width and closes again", async () => {
    const page = await open("expand-button", { icon: "+", children: "Add to list" });
    const width = (): Promise<number> => page.locator(".anwyn-button").evaluate((el: HTMLElement) => el.offsetWidth);
    const closed = await width();
    await page.locator(".anwyn-button").hover();
    await page.waitForFunction(
      (w) => (document.querySelector<HTMLElement>(".anwyn-button")?.offsetWidth ?? 0) > w + 40,
      closed,
    );
    await page.mouse.move(0, 0);
    await page.waitForFunction((w) => document.querySelector<HTMLElement>(".anwyn-button")?.offsetWidth === w, closed);
    await page.close();
  });

  it("pour: fills from where the pointer came, turns the words with it, and runs out where it left", async () => {
    const page = await open("pour-button", { children: "Start a project" });
    const cut = (): Promise<string> =>
      page.locator(".anwyn-button-poured").evaluate((el) => getComputedStyle(el).clipPath);
    const at = await middle(page, ".anwyn-button-pour");
    assert.equal(await cut(), "circle(0px)");
    await page.mouse.move(at.x - at.width / 2 + 6, at.y);
    await page.waitForFunction(() => {
      const face = document.querySelector(".anwyn-button-poured");
      return face && getComputedStyle(face).clipPath === "none";
    });
    await untilAsleep(page);
    // Both sets of words lie in the same place, so that nothing moves as the ink passes.
    const words = await page.locator(".anwyn-button-words").evaluateAll((all) =>
      all.map((el) => {
        const { x, y, width } = el.getBoundingClientRect();
        return [x, y, width].map((n) => n.toFixed(1)).join();
      }),
    );
    assert.equal(words.length, 2);
    assert.equal(words[0], words[1]);
    await page.mouse.move(at.x + at.width / 2 + 40, at.y);
    await untilAsleep(page);
    const [x, y] = (/path\("M ?(-?[\d.]+)[ ,]+(-?[\d.]+)/.exec(await cut()) ?? []).slice(1).map(Number);
    assert.ok(Math.abs(x - at.width) < 1 && y > 0, `it ran out at ${x},${y}`);
    await page.close();
  });

  it("slide: only the far end confirms", async () => {
    const page = await open("slide-button", { children: "Slide to pay" });
    const state = (): Promise<string | null> => page.locator(".anwyn-button-slide").getAttribute("data-anwyn-state");
    const knob = await middle(page, ".anwyn-button-knob");
    const track = await middle(page, ".anwyn-button-slide");
    await page.mouse.move(knob.x, knob.y);
    await page.mouse.down();
    await page.mouse.move(track.x, knob.y, { steps: 4 });
    await page.mouse.up();
    await eventually(async () => (await state()) === "idle", "it's idle");
    await page.waitForFunction(
      (x) => Math.abs((document.querySelector(".anwyn-button-knob")?.getBoundingClientRect().left ?? 0) - x) < 1,
      knob.x - knob.width / 2,
    );
    // As far from this end as it was from the other. "done" shows for a second, which a slow machine can look past from
    // out here, so the page itself keeps watch from before the slide.
    const gap = knob.x - knob.width / 2 - (track.x - track.width / 2);
    await page.evaluate((gap) => {
      const bed = document.querySelector<HTMLElement>(".anwyn-button-slide");
      const watch = setInterval(() => {
        const end = bed?.querySelector(".anwyn-button-knob")?.getBoundingClientRect();
        if (!bed || !end || bed.dataset.anwynState !== "done") return;
        if (Math.abs(bed.getBoundingClientRect().right - end.right - gap) >= 1) return;
        document.body.dataset.arrived = "";
        clearInterval(watch);
      }, 10);
    }, gap);
    await page.mouse.move(knob.x, knob.y);
    await page.mouse.down();
    await page.mouse.move(track.x + track.width / 2, knob.y, { steps: 4 });
    await page.mouse.up();
    await page.waitForFunction(() => document.body.dataset.arrived === "");
    await page.close();
  });

  it("long labels stay inside a narrow container, clear of the disc", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    const label = "Extraordinarilylongprojectenquiry about the guesthouses";
    for (const [name, root] of [
      ["roll-button", ".anwyn-button-roll"],
      ["liquid-button", ".anwyn-button-liquid"],
      ["slide-button", ".anwyn-button-slide"],
    ] as const) {
      await mount(page, name, { children: label }, { width: 180 });
      const over = await page.locator(root).evaluate((el: HTMLElement) => {
        const outer = el.getBoundingClientRect();
        const disc = el.querySelector(".anwyn-button-disc")?.getBoundingClientRect();
        const words = el.querySelector<HTMLElement>(
          ".anwyn-button-letters, .anwyn-button-words, .anwyn-button-slide-words > span",
        );
        if (!words) return [1, 1];
        // The roll's padding is its fade, which ends in nothing.
        const end = words.getBoundingClientRect().right - parseFloat(getComputedStyle(words).paddingRight);
        const limit = disc && el.matches(".anwyn-button-roll, .anwyn-button-liquid") ? disc.left : outer.right;
        return [outer.width - 180, end - limit];
      });
      assert.ok(
        over.every((by) => by < 1),
        `${name}: ${over.join(", ")}`,
      );
      assert.equal(await page.getByRole("button", { name: label }).count(), 1);
    }
    await page.close();
  });
});
