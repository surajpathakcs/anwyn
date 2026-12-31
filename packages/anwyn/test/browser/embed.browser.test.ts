import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { eventually, launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

/** Stands in for their players: says it is 40 seconds in when asked, and ends when pressed. */
const PLAYER = `<!doctype html><body style="margin:0;background:#333">
<button style="width:100vw;height:100vh">end</button>
<script>
  const youtube = location.hostname.includes("youtube");
  const say = (message) => parent.postMessage(JSON.stringify(message), "*");
  addEventListener("message", ({ data }) => (document.title += data));
  addEventListener("message", () =>
    say(youtube ? { event: "infoDelivery", info: { currentTime: 40 } } : { event: "playProgress", data: { seconds: 40 } }));
  document.querySelector("button").onclick = () =>
    say(youtube ? { event: "onStateChange", info: 0 } : { event: "ended" });
</script>`;

describe("embed in a real browser", () => {
  let browser: Browser;
  let server: Awaited<ReturnType<typeof startServer>>;
  before(async () => {
    server = await startServer();
    browser = await launch({ frameLimit: true });
  });
  after(async () => {
    await browser.close();
    await server.close();
  });
  const open = async (props: Record<string, unknown> = {}) => {
    const page = await browser.newPage({ viewport: { width: 1000, height: 640 } });
    const errors = watchErrors(page);
    const asked: string[] = [];
    await page.route(/^https:\/\/(www\.youtube-nocookie\.com|player\.vimeo\.com)\//, (route) => {
      asked.push(route.request().url());
      return route.fulfill({ contentType: "text/html", body: PLAYER });
    });
    await openHarness(page, server.url);
    await mount(page, "embed", props);
    await page.locator(".anwyn-embed").evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
    return { page, errors, asked };
  };
  const press = async (page: Page): Promise<void> => {
    const still = page.getByRole("button", { name: /^Play Bunny/ });
    await still.hover();
    await still.click();
    await page.frameLocator("iframe").getByRole("button", { name: "end" }).waitFor();
    await eventually(() => page.locator(".anwyn-embed-film[data-anwyn-shown]").count().then(Boolean), "it loaded");
    await eventually(
      () => page.evaluate(() => document.getAnimations().every(({ id }) => id !== "anwyn-grow")),
      "it has grown",
    );
  };
  const gone = (page: Page): Promise<void> =>
    eventually(async () => (await page.locator("dialog[open], iframe").count()) === 0, "it's gone");
  /** The message from their frame takes a moment to arrive, and nothing shows that it has. */
  const heard = (page: Page): Promise<unknown> =>
    page.evaluate(
      () => new Promise((resolve) => window.addEventListener("message", resolve, { once: true, capture: true })),
    );

  it("asks them for nothing until pressed, and carries on after Escape", async () => {
    const { page, errors, asked } = await open();
    assert.equal(asked.length, 0);
    const home = await page.locator(".anwyn-embed-still").boundingBox();
    const first = heard(page);
    await press(page);
    await first;
    assert.equal(asked.length, 1);
    await page.keyboard.press("Escape");
    await gone(page);
    assert.deepEqual(await page.locator(".anwyn-embed-still").boundingBox(), home);
    await press(page);
    assert.equal(new URL(asked[1]).searchParams.get("start"), "40");
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("folds back on a press outside, and by itself at the end", async () => {
    const { page } = await open({ src: "https://vimeo.com/123" });
    const first = heard(page);
    await press(page);
    await first;
    await page.mouse.move(8, 320);
    await page.mouse.click(8, 320);
    await gone(page);
    await press(page);
    assert.match((await page.locator("iframe").getAttribute("src")) ?? "", /#t=40s$/);
    // Not a click of the mouse: the frame can be gone before Playwright has seen the end of one, and it waits for that.
    await page
      .frameLocator("iframe")
      .getByRole("button", { name: "end" })
      .evaluate((el: HTMLElement) => el.click());
    await gone(page);
    await page.getByRole("button", { name: "Play Bunny again" }).waitFor();
    await page.close();
  });

  it("keeps the keyboard after a press on their player, but not after Tab", async () => {
    const { page, errors } = await open();
    await press(page);
    const inside = page.frameLocator("iframe").locator("body");
    const holds = (selector: string): Promise<boolean> =>
      page.evaluate((to) => document.activeElement?.matches(to) === true, selector);
    await inside.evaluate((body) => (body.innerHTML = "their controls"));
    await page.mouse.click(500, 320);
    await eventually(() => holds(".anwyn-embed-film"), "the focus came back");
    await page.keyboard.press("m");
    const told = (): Promise<string> => inside.evaluate(() => document.title);
    await eventually(async () => (await told()).includes('"func":"mute"'), "their player was told");
    await inside.evaluate((body) => (body.innerHTML = "<button>theirs</button>"));
    await page.keyboard.press("Tab");
    await eventually(() => holds("iframe"), "Tab goes in");
    await page.waitForTimeout(100); // nothing says that it stays
    assert.ok(await holds("iframe"));
    await page.keyboard.press("Shift+Tab");
    await eventually(() => holds("button"), "and out again, to Close");
    await page.keyboard.press("Escape");
    await gone(page);
    assert.deepEqual(errors(), []);
    await page.close();
  });

  it("plays in its place when asked to", async () => {
    const { page, errors } = await open({ opens: "inline" });
    const home = await page.locator(".anwyn-embed").boundingBox();
    await press(page);
    assert.equal(await page.locator("dialog").count(), 0);
    assert.deepEqual(await page.locator("iframe").boundingBox(), home);
    assert.deepEqual(errors(), []);
    await page.close();
  });
});
