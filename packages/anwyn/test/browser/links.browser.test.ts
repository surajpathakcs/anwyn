import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, framesDuring, launch, mount, openHarness, startAtTop, untilAsleep, watchErrors } from "./helpers";
import { startServer } from "./server";

/** How far (px) the end of the first link is from the left side of the node it goes to. */
const gap = (page: Page): Promise<number> =>
  page.evaluate(() => {
    const path = document.querySelector<SVGPathElement>(".anwyn-links-line");
    const node = document.querySelectorAll(".anwyn-links-node")[1].getBoundingClientRect();
    const from = document.querySelector(".anwyn-links-lines")?.getBoundingClientRect();
    if (!path || !from || !path.getAttribute("d")) return Infinity;
    const end = path.getPointAtLength(path.getTotalLength());
    return Math.hypot(from.left + end.x - node.left, from.top + end.y - node.top - node.height / 2);
  });

describe("links in a real browser", () => {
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
    const page = await browser.newPage();
    const errors = watchErrors(page);
    await openHarness(page, server.url, { reducedMotion });
    await mount(page, "links", props, { width: 460 });
    await startAtTop(page);
    return { page, errors };
  };

  it("is tied to its nodes in every frame while they move", async () => {
    const { page, errors } = await open();
    await eventually(async () => (await gap(page)) < 1, "it reached the other node");
    // Asked after everyone else's frame, as it goes on the screen.
    const worst = await page.evaluate(async () => {
      document.querySelector<HTMLElement>("#stage button")?.click();
      let worst = 0;
      const line = document.querySelector<SVGPathElement>(".anwyn-links-line");
      const svg = document.querySelector(".anwyn-links-lines");
      const node = document.querySelectorAll(".anwyn-links-node")[1];
      for (let i = 0; i < 30; i++) {
        await new Promise((done) =>
          requestAnimationFrame(() => {
            const { port1, port2 } = new MessageChannel();
            port1.onmessage = () => {
              port1.close();
              done(null);
            };
            queueMicrotask(() => port2.postMessage(0));
          }),
        );
        if (!line || !svg) continue;
        const end = line.getPointAtLength(line.getTotalLength());
        const now = node.getBoundingClientRect();
        worst = Math.max(worst, Math.abs(svg.getBoundingClientRect().top + end.y - now.top - now.height / 2));
      }
      return worst;
    });
    assert.ok(worst < 8, `it was ${worst}px off`);
    await eventually(async () => (await gap(page)) < 1, "it is there again");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("finds a node again that was moved without a word", async () => {
    const { page } = await open({ links: [{ from: "a", to: "b" }] });
    await untilAsleep(page);
    await page.locator("#ruled").evaluate((el) => {
      el.animate([{ translate: "0 0" }, { translate: "0 120px" }], { duration: 300, fill: "forwards" });
    });
    await page.waitForTimeout(800);
    assert.ok((await gap(page)) < 1, `it was ${await gap(page)}px off after an el.animate()`);
    await untilAsleep(page);
    await page.locator("#ruled").evaluate((el) => {
      el.setAttribute("data-far", "");
    });
    assert.ok((await gap(page)) < 1, `it was ${await gap(page)}px off after an attribute`);
    await page.close();
  });

  it("stays awake through the rests of an animation, but not for one that moves no node", async () => {
    const { page } = await open({ rests: true, links: [{ from: "a", to: "b" }] });
    await eventually(async () => (await gap(page)) < 1, "it reached the other node");
    const worst = await page.evaluate(async () => {
      const line = document.querySelector<SVGPathElement>(".anwyn-links-line");
      const svg = document.querySelector(".anwyn-links-lines");
      const node = document.querySelectorAll(".anwyn-links-node")[1];
      let worst = 0;
      const start = performance.now();
      while (line && svg && performance.now() - start < 5500) {
        await new Promise(requestAnimationFrame);
        await new Promise((done) => setTimeout(done));
        const end = line.getPointAtLength(line.getTotalLength());
        const now = node.getBoundingClientRect();
        worst = Math.max(worst, Math.abs(svg.getBoundingClientRect().top + end.y - now.top - now.height / 2));
      }
      return worst;
    });
    // The clock of the animation may go on a little between the frame and the look at it.
    assert.ok(worst < 12, `it was ${worst}px off`);
    await page.close();
    const { page: pale } = await open({ pales: true, links: [{ from: "a", to: "b" }] });
    await untilAsleep(pale);
    await pale.close();
  });

  it("follows a hand as far in something that is scaled", async () => {
    const went: number[] = [];
    for (const scale of [1, 0.5, 2]) {
      const { page } = await open({ scale });
      const node = page.locator(".anwyn-links-node").first();
      const home = await node.boundingBox();
      assert.ok(home);
      await page.mouse.move(home.x + 20, home.y + 15);
      await page.mouse.down();
      await page.mouse.move(home.x + 20, home.y + 115, { steps: 5 });
      went.push(((await node.boundingBox())?.y ?? 0) - home.y);
      await page.close();
    }
    assert.ok(Math.max(...went) - Math.min(...went) < 1, went.join());
  });

  it("follows a hand at once, and goes home with it", async () => {
    const { page } = await open();
    const node = page.locator(".anwyn-links-node").first();
    const home = await node.boundingBox();
    assert.ok(home);
    await page.mouse.move(home.x + 50, home.y + 30);
    await page.mouse.down();
    await page.mouse.move(home.x + 90, home.y + 130, { steps: 5 });
    const [moved, off] = await page.evaluate(() => {
      const el = document.querySelector(".anwyn-links-node");
      const path = document.querySelector<SVGPathElement>(".anwyn-links-line");
      const from = document.querySelector(".anwyn-links-lines")?.getBoundingClientRect();
      const box = el?.getBoundingClientRect();
      if (!path || !from || !box) return [0, Infinity];
      const start = path.getPointAtLength(0);
      return [box.top, Math.abs(from.left + start.x - box.right)];
    });
    assert.ok(moved > home.y + 60);
    assert.ok(off < 1, `it was ${off}px off`);
    await page.mouse.up();
    await eventually(() => node.evaluate((el) => (el as HTMLElement).style.translate === ""), "it went home");
    assert.equal((await node.boundingBox())?.y, home.y);
    await page.close();
  });

  it("does no work once it's still, or out of view, and picks up a node that comes back", async () => {
    const { page } = await open({ failed: true });
    await untilAsleep(page);
    const lines = (): Promise<number> =>
      page.locator(".anwyn-links-line").evaluateAll((all) => all.filter((el) => el.getAttribute("d")).length);
    assert.equal(await lines(), 2);
    await page.getByRole("button", { name: "Take away" }).click();
    await eventually(async () => (await lines()) === 1, "it went with its node");
    await page.getByRole("button", { name: "Take away" }).click();
    await eventually(async () => (await lines()) === 2, "it came back");
    await page.close();
    const { page: busy } = await open();
    await busy.evaluate(() => window.scrollTo(0, 1200));
    await busy.waitForTimeout(200);
    assert.equal(await framesDuring(busy, 300), 0);
    await busy.close();
  });

  it("is whole and still at once with reduced motion", async () => {
    const { page } = await open({}, true);
    await untilAsleep(page);
    assert.ok((await gap(page)) < 1);
    assert.notEqual(await page.locator(".anwyn-links-head").first().getAttribute("d"), "");
    await page.getByRole("button", { name: "Move" }).click();
    await untilAsleep(page);
    assert.ok((await gap(page)) < 1);
    await page.close();
  });
});
