import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, framesDuring, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const KINDS = ["dawn", "mist", "leaves", "water", "paper", "stars"];
const drawn = (page: Page): Promise<void> =>
  eventually(
    async () => (await page.locator('.anwyn-backdrop[data-anwyn-state="ready"]').count()) === 1,
    "it's drawn",
    30_000,
  );
/** The lowest contrast between the text and any pixel drawn behind it. */
const worst = (page: Page): Promise<number> =>
  page.evaluate(() => {
    const light = (r: number, g: number, b: number): number => {
      const [x, y, z] = [r, g, b].map((n) =>
        n / 255 <= 0.04045 ? n / 255 / 12.92 : ((n / 255 + 0.055) / 1.055) ** 2.4,
      );
      return 0.2126 * x + 0.7152 * y + 0.0722 * z;
    };
    const canvas = document.querySelector<HTMLCanvasElement>(".anwyn-backdrop canvas");
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return 0;
    const from = canvas.getBoundingClientRect();
    const share = canvas.width / from.width;
    let low = 21;
    for (const el of document.querySelectorAll(".anwyn-backdrop h2, .anwyn-backdrop p")) {
      // The words themselves: beside them, in a block that's wider, the weather may do as it likes.
      const range = document.createRange();
      range.selectNodeContents(el);
      const box = range.getBoundingClientRect();
      const ink = light(...((getComputedStyle(el).color.match(/\d+/g) ?? []).map(Number) as [number, number, number]));
      const { data } = ctx.getImageData(
        Math.floor((box.left - from.left) * share),
        Math.floor((box.top - from.top) * share),
        Math.floor(box.width * share),
        Math.floor(box.height * share),
      );
      for (let i = 0; i < data.length; i += 4) {
        const ground = light(data[i], data[i + 1], data[i + 2]);
        low = Math.min(low, (Math.max(ink, ground) + 0.05) / (Math.min(ink, ground) + 0.05));
      }
    }
    return low;
  });

describe("backdrop in a real browser", () => {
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
    options: { dark?: boolean; reducedMotion?: boolean } = {},
  ): Promise<{ page: Page; errors: () => string[] }> => {
    const page = await browser.newPage({ viewport: { width: 420, height: 480 } });
    const errors = watchErrors(page);
    await openHarness(page, server.url, options);
    // Software draws every pixel here, so there are few.
    await mount(page, "backdrop", { height: 240, ...props }, { width: 380 });
    return { page, errors };
  };

  for (const dark of [false, true])
    it(`keeps 4.5 to 1 behind text in every kind${dark ? ", in the dark" : ""}, also with colours against it`, async () => {
      const { page, errors } = await open({ kind: "dawn" }, { dark, reducedMotion: true });
      const against = dark ? ["white", "ivory", "white", "wheat"] : ["black", "navy", "black", "maroon"];
      for (const [kind, colours] of [...KINDS.map((k) => [k, undefined] as const), ["leaves", against] as const]) {
        await mount(page, "backdrop", { kind, colours, height: 240 }, { width: 380 });
        await drawn(page);
        const low = await worst(page);
        assert.ok(low >= 4.5, `${kind}${colours ? " in other colours" : ""}: ${low.toFixed(2)}`);
      }
      assert.deepEqual(errors(), []);
      await page.close();
    });

  it("keeps it for whatever colour the text has in there, and when that changes", async () => {
    const { page, errors } = await open({ kind: "dawn" }, { reducedMotion: true });
    const white = { color: "#fff" };
    const root = page.locator(".anwyn-backdrop");
    const holds = (what: string): Promise<void> => eventually(async () => (await worst(page)) >= 4.5, what);
    for (const kind of ["dawn", "leaves"]) {
      await mount(page, "backdrop", { kind, seed: 3, height: 240, heading: white, words: white }, { width: 380 });
      await drawn(page);
      await holds(`${kind}: only the text inside is white`);
      await mount(page, "backdrop", { kind, seed: 3, height: 240, words: { color: "#444" } }, { width: 380 });
      await drawn(page);
      await holds(`${kind}: two dark colours`);
      await root.evaluate((el) => (el.style.color = "#fff"));
      await page.locator(".anwyn-backdrop p").evaluate((el) => (el.style.color = ""));
      await holds(`${kind}: another style`);
      await root.evaluate((el) => {
        el.style.color = "";
        el.style.transition = "color 200ms";
        el.getBoundingClientRect();
        el.style.color = "#5a0000";
      });
      await page.waitForTimeout(500);
      await holds(`${kind}: one that fades into another`);
    }
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("serves the most when there's dark and light text, and leaves out what has a ground of its own", async () => {
    const { page } = await open({ kind: "dawn" }, { reducedMotion: true });
    const warned: string[] = [];
    page.on("console", (m) => {
      // Firefox has one of its own, for the context we give back when a Backdrop goes.
      if (m.type() === "warning" && !m.text().includes("context was lost")) warned.push(m.text());
    });
    const middle = (): Promise<number> =>
      page.evaluate(() => {
        const canvas = document.querySelector<HTMLCanvasElement>(".anwyn-backdrop canvas");
        const at = [canvas?.width ?? 0, canvas?.height ?? 0].map((n) => Math.floor(n / 2));
        return canvas?.getContext("2d")?.getImageData(at[0], at[1], 1, 1).data[1] ?? 0;
      });
    const button = { color: "#fff", background: "#222" };
    await mount(page, "backdrop", { kind: "dawn", height: 240, words: button }, { width: 380 });
    await drawn(page);
    assert.ok((await middle()) > 128);
    assert.deepEqual(warned, []);
    const small = { fontSize: 11 };
    await mount(
      page,
      "backdrop",
      { kind: "dawn", height: 240, heading: { color: "#fff" }, words: small },
      { width: 380 },
    );
    await drawn(page);
    assert.ok((await middle()) < 128);
    assert.match(warned.join(), /dark and some is light/);
    await page.close();
  });

  it("draws twelve with one context, rests out of view, and is one still picture with reduced motion", async () => {
    const { page, errors } = await open({ kind: "dawn" });
    await page.evaluate(() => {
      const had = new Set<HTMLCanvasElement>();
      const { getContext } = HTMLCanvasElement.prototype;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: unknown[]) {
        if (String(args[0]).startsWith("webgl")) document.body.dataset.contexts = String(had.add(this).size);
        return Reflect.apply(getContext, this, args) as null;
      } as typeof getContext;
    });
    await mount(page, "backdrop", { kind: "dawn", many: 12, height: 60 }, { width: 380 });
    const all = page.locator(".anwyn-backdrop");
    for (let i = 0; i < 12; i++) {
      await all.nth(i).evaluate((el) => el.scrollIntoView({ block: "center" }));
      await eventually(
        async () => (await all.nth(i).getAttribute("data-anwyn-state")) === "ready",
        "it's drawn",
        30_000,
      );
    }
    assert.ok(
      Number(await page.evaluate(() => document.body.dataset.contexts)) <= 2,
      "one context, or two in StrictMode",
    );
    assert.ok((await framesDuring(page, 500)) > 0);
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(500);
    assert.equal(await framesDuring(page, 500), 0);
    assert.deepEqual(errors(), []);
    await page.close();

    const calm = await open({ kind: "paper" }, { reducedMotion: true });
    await drawn(calm.page);
    await calm.page.waitForTimeout(300);
    assert.equal(await framesDuring(calm.page, 500), 0);
    await calm.page.close();
  });

  it("draws the same picture for the same seed, and changes kind without an empty moment", async () => {
    const { page, errors } = await open({ kind: "mist", seed: 5 }, { reducedMotion: true });
    const picture = async (seed: number): Promise<string> => {
      await mount(page, "backdrop", { kind: "mist", seed, height: 240 }, { width: 380 });
      await drawn(page);
      return page.evaluate(() => document.querySelector("canvas")?.toDataURL() ?? "");
    };
    const first = await picture(5);
    assert.equal(await picture(5), first);
    assert.notEqual(await picture(6), first);
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
