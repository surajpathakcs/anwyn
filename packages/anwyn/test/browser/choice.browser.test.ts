import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser } from "playwright-core";
import { launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("choice in a real browser", () => {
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

  const open = async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "choice", {});
    return { page, errors };
  };

  it("switch: a click turns it, and a drag turns it back", async () => {
    const { page, errors } = await open();
    const input = page.getByRole("switch", { name: "Porch light" });
    const face = page.locator(".anwyn-switch-face");
    await face.hover();
    await face.click();
    assert.equal(await input.isChecked(), true);
    const box = await face.boundingBox();
    assert.ok(box);
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width - 8, y);
    await page.mouse.down();
    await page.mouse.move(box.x, y, { steps: 6 });
    await page.mouse.up();
    assert.equal(await input.isChecked(), false);
    // A quick flick is off the switch by its first move.
    await page.mouse.move(box.x + 8, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width + 40, y);
    await page.mouse.up();
    assert.equal(await input.isChecked(), true);
    await face.click();
    // Out and back again ends where it began.
    await page.mouse.move(box.x + 8, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width, y, { steps: 6 });
    await page.mouse.move(box.x + 8, y, { steps: 6 });
    await page.mouse.up();
    assert.equal(await input.isChecked(), false);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("checkbox: the label and Space both tick it", async () => {
    const { page } = await open();
    const input = page.getByRole("checkbox", { name: "Head torch" });
    await page.getByText("Head torch").hover();
    await page.getByText("Head torch").click();
    assert.equal(await input.isChecked(), true);
    await input.press("Space");
    assert.equal(await input.isChecked(), false);
    await page.close();
  });

  it("cards: the frame lands on the chosen card, by mouse and by arrow", async () => {
    const { page, errors } = await open();
    const framed = (n: number) =>
      page.waitForFunction((i) => {
        const card = document.querySelectorAll(".anwyn-radio-card")[i]?.getBoundingClientRect();
        const frame = document.querySelector(".anwyn-radio-cards-frame")?.getBoundingClientRect();
        return !!card && !!frame && Math.abs(card.x - frame.x) < 0.5 && Math.abs(card.width - frame.width) < 0.5;
      }, n);
    await framed(0);
    await page.getByText("Kippers").hover();
    await page.getByText("Kippers").click();
    await framed(1);
    await page.keyboard.press("ArrowLeft");
    await framed(0);
    assert.equal(await page.getByRole("radio", { name: "Porridge" }).isChecked(), true);
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
