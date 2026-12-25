import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("questions in a real browser", () => {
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

  const open = async (props: Record<string, unknown> = {}, reducedMotion = false) => {
    const page = await browser.newPage({ viewport: { width: 700, height: 600 } });
    const errors = watchErrors(page);
    await openHarness(page, server.url, { reducedMotion });
    await mount(page, "questions", props);
    return { page, errors };
  };

  it("is answered by keys, and sent again when it was lost", async () => {
    const { page, errors } = await open();
    await page.keyboard.press("Tab");
    await page.keyboard.press("ArrowDown"); // an arrow chooses, as among any radios
    assert.equal(await page.getByRole("radio", { name: "The Loft" }).isChecked(), true);
    await page.keyboard.press("3");
    await page.keyboard.press("Enter");
    await page.getByRole("group", { name: /Anything else/ }).waitFor();
    await page.keyboard.press("2");
    await page.keyboard.type("2 dog towels");
    await page.keyboard.press("Enter");
    await page.getByText("Your answers").waitFor();
    await page.keyboard.press("Enter");
    await page.getByText("didn’t get through").waitFor();
    await page.keyboard.press("Enter");
    await page.getByText("Sent", { exact: true }).waitFor();
    assert.equal(await page.locator("output").textContent(), '{"room":["The Boat Room"],"note":["2 dog towels"]}');
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), "Sent");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("glides to its new height, and never loses the focus", async () => {
    const { page, errors } = await open();
    const height = (): Promise<number> =>
      page.locator(".anwyn-questions-card").evaluate((el) => el.getBoundingClientRect().height);
    const tall = await height();
    // Written down as it starts: a slow machine is only asked once it's over.
    await page.locator(".anwyn-questions-card").evaluate((el) => {
      const animate = el.animate.bind(el);
      el.animate = (frames, options) => {
        el.setAttribute("data-from", String((frames as { height: string[] }).height[0]));
        return animate(frames, options);
      };
    });
    await page.getByRole("radio", { name: "The Byre" }).click();
    await page.getByRole("button", { name: "Next" }).click();
    assert.equal(await page.locator(".anwyn-questions-card").getAttribute("data-from"), `${tall}px`);
    await eventually(
      () => page.evaluate(() => document.querySelector(".anwyn-questions-card")?.getAnimations().length === 0),
      "it's still",
    );
    assert.ok((await height()) < tall);
    await page.getByRole("button", { name: "Back" }).click();
    assert.equal(await page.evaluate(() => (document.activeElement as HTMLInputElement).value), "The Byre");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("fits 280 px right to left, and doesn't move with reduced motion", async () => {
    const { page } = await open({ width: 280, dir: "rtl" }, true);
    await page.getByRole("radio", { name: "The Byre" }).click();
    await page.getByRole("button", { name: "Next" }).click();
    assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
    assert.equal(
      await page.evaluate(() => {
        const root = document.querySelector(".anwyn-questions");
        return root !== null && root.clientWidth === 280 && root.scrollWidth <= 280;
      }),
      true,
    );
    await page.close();
  });
});
