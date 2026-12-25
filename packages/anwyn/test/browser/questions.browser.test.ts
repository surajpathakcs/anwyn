import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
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

  /** Long enough for a new view to take a press on the way on. */
  const rest = (page: Page): Promise<void> => page.waitForTimeout(450);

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
    await rest(page);
    await page.keyboard.press("Enter");
    await page.getByText("Your answers").waitFor();
    await rest(page);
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

  it("isn't run through by a double press", async () => {
    const { page, errors } = await open();
    await page.getByRole("radio", { name: "The Byre" }).click();
    const next = await page.locator(".anwyn-questions-go").boundingBox();
    assert.ok(next);
    await page.mouse.click(next.x + 10, next.y + 10);
    await page.waitForTimeout(150);
    const go = await page.locator(".anwyn-questions-go").boundingBox();
    assert.ok(go);
    await page.mouse.click(go.x + 10, go.y + 10);
    assert.equal(await page.getByText("Your answers").count(), 0);
    await page.keyboard.press("Backspace");
    await page.getByRole("radio", { name: "The Byre" }).focus();
    await rest(page);
    await page.keyboard.press("Enter");
    await page.waitForTimeout(120);
    await page.keyboard.press("Enter");
    assert.equal(await page.getByRole("group", { name: /Anything else/ }).count(), 1);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("can be tried again when nothing is heard", async () => {
    const page = await browser.newPage({ viewport: { width: 390, height: 700 } });
    await page.clock.install();
    await openHarness(page, server.url);
    await mount(page, "questions", { silent: true, width: 320 });
    await page.getByRole("radio", { name: "The Byre" }).click();
    await page.getByRole("button", { name: "Next" }).click();
    await rest(page);
    await page.getByRole("button", { name: "Leave it" }).click();
    await rest(page);
    await page.getByRole("button", { name: "Send" }).click();
    await page.clock.fastForward(8100);
    await page.getByText("Still sending").waitFor();
    await page.getByRole("button", { name: "Try again" }).click();
    await page.getByText("Sent", { exact: true }).waitFor();
    await page.close();
  });
});
