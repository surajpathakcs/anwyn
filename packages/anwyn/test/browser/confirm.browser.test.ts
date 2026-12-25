import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const asked = (page: Page) => page.getByRole("alertdialog");
const gone = (page: Page) => asked(page).waitFor({ state: "detached" });
const says = (page: Page, text: string) =>
  eventually(async () => (await page.getByTestId("said").textContent()) === text, `said ${text}`);
const focused = (page: Page) =>
  page.evaluate(() => {
    const at = document.activeElement;
    return at === document.body ? "BODY" : ((at?.getAttribute("aria-label") || at?.textContent || at?.tagName) ?? "");
  });

describe("confirm in a real browser", () => {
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

  const open = async (options: Parameters<Browser["newPage"]>[0] = {}) => {
    const page = await browser.newPage(options);
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "confirm");
    return { page, errors };
  };

  it("stays open in development mode, starts safe, and takes Escape for no", async () => {
    const { page, errors } = await open();
    await button(page, "Delete Loft").click();
    await asked(page).waitFor();
    await page.waitForTimeout(600);
    assert.equal(await focused(page), "Cancel");
    await page.keyboard.press("Escape");
    await gone(page);
    await says(page, "kept Loft");
    assert.equal(await focused(page), "Delete Loft");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("gives the focus to the list when the answer removes what asked", async () => {
    const { page, errors } = await open();
    await button(page, "Delete Loft").focus();
    await page.keyboard.press("Enter");
    await asked(page).waitFor();
    await page.waitForTimeout(600);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await gone(page);
    await says(page, "deleted Loft");
    await eventually(async () => (await focused(page)) !== "BODY", "focus somewhere");
    assert.equal(await focused(page), "Rooms");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("says why it couldn't, and a second Escape mid-way doesn't lose it", async () => {
    const { page, errors } = await open();
    await button(page, "Delete Byre").click();
    await page.waitForTimeout(600);
    await button(page, "Delete").click();
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await page.getByRole("alert").filter({ hasText: "Friday" }).waitFor();
    assert.equal(await asked(page).count(), 1);
    assert.notEqual(await focused(page), "BODY");
    await button(page, "Cancel").click();
    await gone(page);
    await says(page, "kept Byre");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("takes no yes from the key or the double click that asked", async () => {
    const { page, errors } = await open();
    await button(page, "Delete Loft").focus();
    await page.keyboard.down("Enter");
    await asked(page).waitFor();
    // Held down, past the moment in which nothing is taken.
    await page.waitForTimeout(700);
    await page.keyboard.down("Enter");
    await page.keyboard.down("Enter");
    await page.keyboard.up("Enter");
    await page.keyboard.press("Tab");
    assert.equal(await asked(page).count(), 1);
    await page.keyboard.press("Escape");
    await gone(page);
    await button(page, "Delete Loft").click();
    const yes = button(page, "Delete");
    const box = await yes.boundingBox();
    assert.ok(box);
    await page.waitForTimeout(200);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(400);
    assert.equal(await asked(page).count(), 1);
    assert.equal(await yes.getAttribute("aria-disabled"), null);
    await yes.click();
    await gone(page);
    await says(page, "deleted Loft");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("shows one asked from inside onConfirm on top, and goes back to the outer one", async () => {
    const { page, errors } = await open();
    await button(page, "Sell the house").click();
    await page.waitForTimeout(600);
    await button(page, "Confirm").click();
    await button(page, "Really").waitFor();
    await page.waitForTimeout(600);
    // A second Escape there isn't an answer to the one underneath.
    await page.keyboard.press("Escape");
    await page.getByRole("alert").filter({ hasText: "Kept." }).waitFor();
    assert.equal(await asked(page).count(), 1);
    assert.notEqual(await focused(page), "BODY");
    await button(page, "Confirm").click();
    await button(page, "Really").waitFor();
    await page.waitForTimeout(600);
    await button(page, "Really").click({ timeout: 3000 });
    await eventually(async () => (await asked(page).count()) === 0, "both gone");
    await says(page, "sold");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    it(`lies at the bottom of a phone and waits for the word, motion ${reducedMotion}`, async () => {
      const { page, errors } = await open({ viewport: { width: 320, height: 600 }, hasTouch: true, isMobile: true });
      await page.emulateMedia({ reducedMotion });
      await button(page, "Close the house").tap();
      await asked(page).waitFor();
      await page.waitForTimeout(600);
      const box = await asked(page).boundingBox();
      assert.ok(box && box.x >= 0 && box.x + box.width <= 320 && box.y + box.height > 560);
      const yes = button(page, "Close it");
      assert.ok(((await yes.boundingBox())?.height ?? 0) >= 44);
      assert.equal(await yes.getAttribute("aria-disabled"), "true");
      await page.waitForTimeout(100);
      await page.getByRole("textbox").fill("Close");
      await page.keyboard.press("Enter");
      await gone(page);
      await says(page, "closed");
      assert.deepEqual(errors(), []);
      await page.close();
    });
  }
});
