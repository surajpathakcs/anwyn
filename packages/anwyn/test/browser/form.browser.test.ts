import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser } from "playwright-core";
import { launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("form in a real browser", () => {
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

  it("goes to each mistake, then sends once and gives way to the thanks", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "form");
    const name = page.getByRole("textbox", { name: "Your name" });
    const question = page.getByRole("textbox", { name: "Question" });
    const send = page.getByRole("button", { name: "Send" });
    await send.hover();
    await send.click();
    await page.getByText("2 things to look at").waitFor();
    assert.equal(await name.evaluate((el) => el === document.activeElement), true);
    await page.getByRole("button", { name: /^Question/ }).click();
    assert.equal(await question.evaluate((el) => el === document.activeElement), true);
    await page.keyboard.type("Is there a cot?");
    await name.click();
    await page.keyboard.type("Ann");
    await send.hover();
    await send.click();
    const sending = page.getByRole("button", { name: "Sending" });
    await sending.click({ force: true });
    await page.getByText("Thank you.").waitFor();
    assert.equal(await page.locator("output").textContent(), "1");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("does not lose a click when leaving a field would write an error", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "form");
    const question = page.getByRole("textbox", { name: "Question" });
    await question.click();
    await page.keyboard.type("a");
    await page.keyboard.press("Backspace");
    const send = page.getByRole("button", { name: "Send" });
    await send.hover();
    await send.click();
    await page.getByText("2 things to look at").waitFor();
    await page.close();
  });

  it("goes through steps by keyboard, inside a narrow page", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "form", { steps: true }, { width: 320 });
    await page.getByRole("textbox", { name: "Arriving" }).click();
    await page.keyboard.press("Enter");
    await page.getByText("1 thing to look at").waitFor();
    await page.keyboard.type("Friday");
    await page.keyboard.press("Enter");
    await page.getByText("Step 2 of 2").waitFor();
    assert.equal(await page.getByRole("textbox").count(), 1);
    await page.getByRole("button", { name: "Back" }).click();
    assert.equal(await page.getByRole("textbox", { name: "Arriving" }).inputValue(), "Friday");
    await page.getByRole("button", { name: "Next" }).click();
    await page.getByRole("textbox", { name: "Your name" }).click();
    await page.keyboard.type("Ann");
    await page.keyboard.press("Enter");
    await page.getByText("Booked.").waitFor();
    assert.equal(await page.locator(".anwyn-form").evaluate((el) => el.scrollWidth <= el.clientWidth), true);
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
