import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser } from "playwright-core";
import { framesDuring, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

const tabs = ["One", "Second", "Third one"].map((label) => ({ id: label, label, content: label + "!" }));

describe("tabs and counter in a real browser", () => {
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

  it("tabs: the mark lands exactly on the chosen tab, and shows only its panel", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "tabs", { tabs, label: "Numbers" });
    await page.getByRole("tab", { name: "Third one" }).click();
    await page.waitForFunction(() => {
      const list = document.querySelector<HTMLElement>(".anwyn-tabs-list");
      const tab = document.querySelector<HTMLElement>('[aria-selected="true"]');
      if (!list || !tab) return false;
      const at = getComputedStyle(list);
      return (
        Math.abs(parseFloat(at.getPropertyValue("--anwyn-tabs-left")) - tab.offsetLeft) < 0.5 &&
        Math.abs(parseFloat(at.getPropertyValue("--anwyn-tabs-right"))) < 0.5
      );
    });
    assert.equal(await page.getByRole("tabpanel").count(), 1);
    assert.equal(await page.getByRole("tabpanel").textContent(), "Third one!");
    assert.equal(await framesDuring(page, 300), 0);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("tabs: scroll inside a narrow page instead of widening it", async () => {
    const page = await browser.newPage();
    await openHarness(page, server.url);
    await mount(page, "tabs", { tabs, label: "Numbers" }, { width: 160 });
    assert.equal(await page.locator(".anwyn-tabs").evaluate((el: HTMLElement) => el.offsetWidth), 160);
    await page.close();
  });

  it("counter: shows one digit per wheel once it has rolled", async () => {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url);
    await mount(page, "counter", { value: 8849, from: 0 });
    await page.waitForFunction(() => {
      const wheels = [...document.querySelectorAll(".anwyn-counter-wheel")];
      const window = document.querySelector(".anwyn-counter-face")?.getBoundingClientRect();
      if (!window || wheels.length !== 4) return false;
      const shown = wheels.map((wheel) =>
        [...wheel.children]
          .filter((digit) => Math.abs(digit.getBoundingClientRect().top - window.top) < 1)
          .map((digit) => digit.textContent)
          .join("/"),
      );
      return shown.join("") === "8849";
    });
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
