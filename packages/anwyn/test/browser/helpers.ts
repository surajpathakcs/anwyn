import { chromium, firefox, webkit, type Browser, type FileChooser, type Page } from "playwright-core";

const CHROME: Record<string, string> = {
  win32: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  linux: "/usr/bin/google-chrome",
  darwin: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
};

/** Which engine the tests run in: ANWYN_BROWSER is "firefox", "webkit" (Safari's) or, left out, Chrome. */
export const engine = process.env.ANWYN_BROWSER ?? "chrome";

/**
 * The installed Chrome (or CHROME_PATH). Never downloads a browser: the other two come from
 * `npx playwright-core install firefox webkit`. SwiftShader gives WebGL in headless mode.
 */
export function launch({ frameLimit = process.platform === "linux" }: { frameLimit?: boolean } = {}): Promise<Browser> {
  if (engine === "firefox") return firefox.launch();
  // Where Windows won't run WebKit, ANWYN_WEBKIT is the address of a Playwright server that has it.
  const elsewhere = process.env.ANWYN_WEBKIT;
  if (engine === "webkit" && elsewhere) return webkit.connect(elsewhere, { exposeNetwork: "<loopback>" });
  if (engine === "webkit") return webkit.launch();
  return chromium.launch({
    executablePath: process.env.CHROME_PATH ?? CHROME[process.platform],
    headless: true,
    args: [
      "--enable-unsafe-swiftshader",
      "--use-angle=swiftshader",
      "--hide-scrollbars",
      // Headless Chrome here caps rAF near 27 fps; frame-count checks need the real pace of the piece.
      "--disable-gpu-vsync",
      // View transitions never advance without the limit, so their tests keep it. On Linux nothing may go without:
      // Chrome there draws at 60 fps with it, and without it can go half a minute between two frames.
      ...(frameLimit ? [] : ["--disable-frame-rate-limit"]),
    ],
  });
}

/** Collects console errors and page errors; call errors() at the end and assert it's empty. */
export function watchErrors(page: Page): () => string[] {
  const found: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") found.push(`console: ${m.text()}`);
  });
  page.on("pageerror", (e) => found.push(`page: ${e.message}`));
  return () => found;
}

/** tsx names the functions inside evaluate() with a helper that the page doesn't have. */
async function nameNothing(page: Page): Promise<void> {
  await page.addInitScript({ content: "globalThis.__name = (f) => f;" });
}

/**
 * Presses as Safari takes them: a button, link, box or radio that's clicked isn't focused, and whatever was loses the
 * focus. Before 18.2 its click doesn't say what made it either. Call it before the page is opened.
 */
export async function pressLikeSafari(page: Page): Promise<void> {
  await nameNothing(page);
  await page.addInitScript(() => {
    const unfocused = "button, a[href], summary, input:is([type=checkbox], [type=radio], [type=file])";
    const focusable = `${unfocused}, input, select, textarea, [tabindex], [contenteditable="true"]`;
    const isQuiet = (el: Element): boolean => el.matches(unfocused) && !el.hasAttribute("tabindex");
    window.addEventListener("mousedown", (event) => {
      let at = event.target instanceof Element ? event.target.closest<HTMLElement>(focusable) : null;
      if (event.defaultPrevented || !at || !isQuiet(at)) return;
      while (at && isQuiet(at)) at = at.parentElement?.closest<HTMLElement>(focusable) ?? null;
      event.preventDefault();
      if (at) at.focus({ preventScroll: true });
      else if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    });
    window.addEventListener(
      "click",
      (event) => Object.defineProperty(event, "pointerType", { value: undefined }),
      true,
    );
  });
}

/** Lays a phone's keyboard over the bottom of the page, or takes it away with 0. Only the visual viewport shrinks. */
export async function layKeyboard(page: Page, height: number): Promise<void> {
  await page.evaluate((tall) => {
    const view = Object.assign(new EventTarget(), {
      scale: 1,
      offsetTop: 0,
      offsetLeft: 0,
      width: window.innerWidth,
      height: window.innerHeight - tall,
    });
    const old = window.visualViewport;
    Object.defineProperty(window, "visualViewport", { value: view, configurable: true });
    // Whoever is listening already listens to the real one.
    view.addEventListener("resize", () => old?.dispatchEvent(new Event("resize")));
    view.dispatchEvent(new Event("resize"));
  }, height);
}

/** Opens the harness and waits for window.__anwyn.ready. */
export async function openHarness(
  page: Page,
  url: string,
  options: { reducedMotion?: boolean; dark?: boolean } = {},
): Promise<void> {
  await nameNothing(page);
  await page.emulateMedia({
    reducedMotion: options.reducedMotion ? "reduce" : "no-preference",
    colorScheme: options.dark ? "dark" : "light",
  });
  // However short a test is with itself, a busy machine may be a while about the page.
  await page.goto(url, { timeout: 60_000 });
  await page.waitForFunction(() => window.__anwyn?.ready === true);
}

/** The page keeps a tall space above the stage, to scroll past. This takes it away: what's mounted is seen at once. */
export async function startAtTop(page: Page): Promise<void> {
  await page.addStyleTag({ content: "#spacer-top { display: none }" });
  await page.evaluate(() => window.scrollTo(0, 0));
}

/** Mounts a piece (props may use "$photo:N" / "$text:N"). */
export async function mount(
  page: Page,
  name: string,
  props?: Record<string, unknown>,
  options?: { width?: number; scrollIntoView?: boolean },
): Promise<void> {
  await page.evaluate(
    ([n, p, o]) =>
      window.__anwyn.mount(
        n as string,
        p as Record<string, unknown> | undefined,
        o as { width?: number; scrollIntoView?: boolean } | undefined,
      ),
    [name, props, options] as const,
  );
  // For what a piece learns by observing itself: its size, and whether it is in view.
  await page.waitForTimeout(60);
}

/** Frames requested during the next `ms` milliseconds of real time. */
export async function framesDuring(page: Page, ms: number): Promise<number> {
  await page.evaluate(() => {
    window.__anwyn.resetFrames();
  });
  await page.waitForTimeout(ms);
  return page.evaluate(() => window.__anwyn.frames());
}

/** Frames requested by anyone else while three are drawn, however long that takes. */
function framesAskedInThree(page: Page): Promise<number> {
  return page.evaluate(async () => {
    window.__anwyn.resetFrames();
    for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
    return window.__anwyn.frames() - 3;
  });
}

/** Waits until the piece stops requesting frames. Slow machines take longer to settle than any fixed wait. */
export async function untilAsleep(page: Page, timeout = 15_000): Promise<void> {
  const end = Date.now() + timeout;
  // Twice in a row, with a few frames drawn too: a busy machine can go 300 ms without one in the middle of a movement.
  for (let quiet = 0; quiet < 2;) {
    const asked = (await framesDuring(page, 300)) + (await framesAskedInThree(page));
    quiet = asked > 0 ? 0 : quiet + 1;
    if (quiet < 2 && Date.now() > end) throw new Error(`still drawing after ${timeout}ms`);
  }
}

/** Waits for something to come true. For where a movement ends: a slow machine can pause on the way there. */
export async function eventually(check: () => Promise<boolean>, what: string, timeout = 10_000): Promise<void> {
  const end = Date.now() + timeout;
  while (!(await check())) {
    if (Date.now() > end) throw new Error(`never happened: ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}

/** Waits `ms`, and then until the page has been drawn again: a slow machine may not have come to it by then. */
export async function pause(page: Page, ms: number): Promise<void> {
  await page.waitForTimeout(ms);
  await page.evaluate(async () => {
    for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
  });
}

/** Does `act` and gives the file chooser it opened. */
export async function chooserFrom(page: Page, act: () => Promise<void>): Promise<FileChooser> {
  const opening = page.waitForEvent("filechooser");
  // A round trip, so that the browser is already listening when the window opens.
  await page.evaluate(() => undefined);
  const [chooser] = await Promise.all([opening, act()]);
  return chooser;
}

/**
 * Drags sideways with the mouse and lets go while moving. False when this machine was too slow about it: a release
 * long after the last move is a hand that had stopped, not a throw. Then start again on a fresh page.
 */
export async function fling(page: Page, from: { x: number; y: number }, by: number): Promise<boolean> {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  const gap = page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        // The last move but one: from there to the release is what the speed is taken from.
        let before = Number.NEGATIVE_INFINITY;
        let last = before;
        window.addEventListener("pointermove", (event) => ([before, last] = [last, event.timeStamp]), true);
        window.addEventListener("pointerup", (event) => resolve(event.timeStamp - before), {
          capture: true,
          once: true,
        });
      }),
  );
  // At the pace of a hand, without waiting for the page to answer: where software draws every frame, that's a hand
  // that stops.
  const sent: Promise<void>[] = [];
  for (let i = 1; i <= 6; i++) {
    sent.push(page.mouse.move(from.x + (by * i) / 6, from.y));
    await new Promise((resolve) => setTimeout(resolve, 16));
  }
  sent.push(page.mouse.up());
  await Promise.all(sent);
  return (await gap) < 80;
}

/** Runs a throw on fresh pages until one was quick enough. */
export async function untilThrown(attempt: () => Promise<{ page: Page; thrown: boolean }>): Promise<Page> {
  for (let tries = 0; tries < 8; tries++) {
    const { page, thrown } = await attempt();
    if (thrown) return page;
    await page.close();
  }
  throw new Error("this machine was too slow to throw anything, 8 times");
}

/** Byte length of a PNG screenshot of the element: a blank or flat element compresses to a few KB. */
export async function screenshotBytes(page: Page, selector: string): Promise<number> {
  const buf = await page.locator(selector).first().screenshot({ type: "png" });
  return buf.length;
}

declare global {
  interface Window {
    __anwyn: {
      mount(
        name: string,
        props?: Record<string, unknown>,
        options?: { width?: number; scrollIntoView?: boolean },
      ): Promise<void>;
      unmount(): void;
      resetFrames(): void;
      frames(): number;
      ready: boolean;
    };
  }
}
