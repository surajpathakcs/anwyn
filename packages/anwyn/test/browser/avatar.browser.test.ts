import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

/** Each face's two edges, and the row's own width. */
const row = (page: Page) =>
  page.evaluate(() => ({
    faces: [...document.querySelectorAll(".anwyn-avatar-place")].map((el) => {
      const { left, right } = el.getBoundingClientRect();
      return { left, right };
    }),
    width: document.querySelector(".anwyn-avatar-group")?.getBoundingClientRect().width,
    window: document.documentElement.clientWidth,
  }));
const apart = async (page: Page): Promise<boolean> => {
  const { faces } = await row(page);
  return faces.every((face, i) => i === 0 || face.left >= faces[i - 1].right);
};

describe("avatar in a real browser", () => {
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

  it("spreads when pointed at, inside the window, and keeps its width", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "avatar");
    const before = await row(page);
    assert.ok(before.faces[1].left < before.faces[0].right);
    await page.getByRole("img", { name: "Mhairi Nicolson" }).hover();
    await eventually(() => apart(page), "the faces come apart");
    const open = await row(page);
    assert.equal(open.width, before.width);
    assert.ok(open.faces.every(({ left, right }) => left >= 0 && right <= open.window));
    await page.mouse.move(5, 300);
    await eventually(async () => !(await apart(page)), "it closes again");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("spreads for the keyboard", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "avatar");
    await page.keyboard.press("Tab");
    await eventually(() => apart(page), "the faces come apart");
    await page.keyboard.press("Enter");
    await eventually(async () => (await page.locator("output").textContent()) === "1", "the button is pressed");
    await page.close();
  });

  it("fades a photo in when it has come, and keeps the initials when it fails", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "avatar", { src: "$photo:0" });
    const seen = (part: string) =>
      page.evaluate((name) => {
        const el = document.querySelector(`.anwyn-avatar-${name}`);
        return el ? getComputedStyle(el).opacity : "";
      }, part);
    await eventually(
      async () => (await seen("photo")) === "1" && (await seen("initials")) === "0",
      "the photo is there",
    );
    await mount(page, "avatar", { src: "data:image/png;base64,no" });
    await page.waitForFunction(() => document.querySelector<HTMLImageElement>(".anwyn-avatar-photo")?.complete);
    assert.equal(await seen("photo"), "0");
    assert.equal(await seen("initials"), "1");
    await page.close();
  });
});
