import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { encode } from "../../src/qr/encode";
import { matrixOf } from "../../src/qr/matrix";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

/** What the screen shows at the middle of every module: 1 for dark. */
async function seen(page: Page, size: number): Promise<string> {
  const shot = await page.locator(".anwyn-qr").screenshot();
  return page.evaluate(
    async ([data, n]) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      [canvas.width, canvas.height] = [image.width, image.height];
      const ctx = canvas.getContext("2d");
      if (!ctx) return "";
      ctx.drawImage(image, 0, 0);
      const module = image.width / (Number(n) + 8);
      let out = "";
      for (let y = 0; y < Number(n); y++) {
        for (let x = 0; x < Number(n); x++) {
          const [r, g, b] = ctx.getImageData((x + 4.5) * module, (y + 4.5) * module, 1, 1).data;
          out += r + g + b < 380 ? "1" : "0";
        }
      }
      return out;
    },
    [shot.toString("base64"), size] as const,
  );
}

describe("qr in a real browser", () => {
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

  it("shows every module as encoded, square or round, light or dark", async () => {
    for (const [shape, dark] of [
      ["square", false],
      ["round", false],
      ["round", true],
    ] as const) {
      const page = await browser.newPage();
      const errors = watchErrors(page);
      await openHarness(page, server.url, { dark });
      const value = "https://example.com/rooms/heather?from=2026-05-04";
      await mount(page, "qr", { value, shape, level: "Q" });
      const encoded = encode(value, "Q");
      assert.ok(encoded);
      const { size, modules } = matrixOf(encoded);
      assert.equal(await seen(page, size), modules.join(""), `${shape} ${dark}`);
      assert.deepEqual(errors(), []);
      await page.close();
    }
  });

  it("fits a narrow page, puts the picture in the middle and keeps its colours when forced", async () => {
    const page = await browser.newPage({ viewport: { width: 320, height: 640 } });
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await page.emulateMedia({ forcedColors: "active" });
    await mount(page, "qr", { picture: "/fixture.svg", size: 600 }, { width: 320 });
    const boxes = await page.evaluate(() =>
      ["anwyn-qr", "anwyn-qr image"].map((name) => document.querySelector(`.${name}`)?.getBoundingClientRect()),
    );
    const [root, picture] = boxes;
    assert.ok(root && picture && root.width <= 320 && Math.abs(root.width - root.height) < 1);
    assert.ok(Math.abs(picture.x + picture.width / 2 - root.x - root.width / 2) < 1);
    await eventually(
      async () =>
        (await page.locator(".anwyn-qr").evaluate((el) => getComputedStyle(el).backgroundColor)) ===
        "rgb(253, 252, 249)",
      "the ground stays",
    );
    assert.deepEqual(errors(), []);
    await page.close();
  });

  for (const [what, ground, page_, said] of [
    ["see-through on a dark page", "transparent", "#16150f", /alike|lighter/],
    ["see-through on white", "transparent", "#ffffff", null],
    ["mostly see-through on a dark page", "rgb(255 255 255 / 0.2)", "#000000", /alike|lighter/],
  ] as const) {
    it(`judges a ground that is ${what} by what is behind it`, async () => {
      const page = await browser.newPage();
      const warned: string[] = [];
      page.on("console", (message) => message.type() === "warning" && warned.push(message.text()));
      await openHarness(page, server.url);
      await page.addStyleTag({ content: `body { background: ${page_} }` });
      await mount(page, "qr", { ground });
      await page.waitForTimeout(100);
      if (said) assert.match(warned.join(), said);
      else assert.deepEqual(warned, []);
      await page.close();
    });
  }
});
