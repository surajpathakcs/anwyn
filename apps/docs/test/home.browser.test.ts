// The landing page's running flow, against the built site. Run `npm run build` first, or set SITE to one that's running.
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { createRequire } from "node:module";
import { after, before, describe, it } from "node:test";
import type { Browser } from "playwright-core";
import { launch, watchErrors } from "../../../packages/anwyn/test/browser/helpers";

const PORT = 3472;
const site = process.env.SITE ?? `http://localhost:${PORT}`;

describe("the landing page", () => {
  let server: ChildProcess | undefined;
  let browser: Browser;
  before(async () => {
    if (!process.env.SITE) {
      const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
      server = spawn(process.execPath, [next, "start", "-p", String(PORT)], { stdio: "ignore" });
      while (!(await fetch(site).catch(() => null))) await new Promise((resolve) => setTimeout(resolve, 200));
    }
    browser = await launch();
  });
  after(async () => {
    await browser.close();
    server?.kill();
  });

  it("keeps the code in sight of whoever signs in, and its steps follow them", async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = watchErrors(page);
    await page.goto(site);
    const flow = page.frameLocator("iframe >> nth=0");
    await flow.getByRole("textbox", { name: "Email" }).fill("robin@farland.test");
    await flow.getByRole("button", { name: /^Continue$/ }).click();
    // This fails when our header lies over it.
    await flow.getByRole("button", { name: "Use it" }).click({ timeout: 8000 });
    await page.locator('[aria-current="step"]', { hasText: "Set up" }).waitFor();
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("shows a problem that's chosen on a phone, though it's under the list", async () => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(site);
    await page.getByRole("button", { name: /^The wrong person/ }).click();
    await page
      .frameLocator('iframe[title^="The wrong person"]')
      .getByRole("heading", { name: /someone else/ })
      .waitFor();
    const seen = () =>
      page.locator('iframe[title^="The wrong person"]').evaluate((frame) => {
        const { top, bottom } = frame.getBoundingClientRect();
        return top >= 0 && bottom <= innerHeight;
      });
    const until = Date.now() + 5000;
    while (!(await seen()) && Date.now() < until) await page.waitForTimeout(100);
    assert.ok(await seen(), "all of it is on the screen");
    await page.close();
  });
});
