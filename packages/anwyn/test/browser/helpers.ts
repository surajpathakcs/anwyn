import { chromium, type Browser, type Page } from "playwright-core";

const CHROME: Record<string, string> = {
  win32: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  linux: "/usr/bin/google-chrome",
  darwin: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
};

/** The installed Chrome (or CHROME_PATH). Never downloads a browser. SwiftShader gives WebGL in headless mode. */
export function launch({ frameLimit = false }: { frameLimit?: boolean } = {}): Promise<Browser> {
  return chromium.launch({
    executablePath: process.env.CHROME_PATH ?? CHROME[process.platform],
    headless: true,
    args: [
      "--enable-unsafe-swiftshader",
      "--use-angle=swiftshader",
      "--hide-scrollbars",
      // Headless Chrome here caps rAF near 27 fps; frame-count checks need the real pace of the piece.
      "--disable-gpu-vsync",
      // View transitions never advance without the limit, so their tests keep it.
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

/** Opens the harness and waits for window.__anwyn.ready. */
export async function openHarness(
  page: Page,
  url: string,
  options: { reducedMotion?: boolean; dark?: boolean } = {},
): Promise<void> {
  await page.emulateMedia({
    reducedMotion: options.reducedMotion ? "reduce" : "no-preference",
    colorScheme: options.dark ? "dark" : "light",
  });
  await page.goto(url);
  await page.waitForFunction(() => window.__anwyn?.ready === true);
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
}

/** Frames requested during the next `ms` milliseconds of real time. */
export async function framesDuring(page: Page, ms: number): Promise<number> {
  await page.evaluate(() => {
    window.__anwyn.resetFrames();
  });
  await page.waitForTimeout(ms);
  return page.evaluate(() => window.__anwyn.frames());
}

/** Waits until the piece requests no frames for 300ms. Slow machines take longer to settle than any fixed wait. */
export async function untilAsleep(page: Page, timeout = 15_000): Promise<void> {
  const end = Date.now() + timeout;
  while ((await framesDuring(page, 300)) > 0) {
    if (Date.now() > end) throw new Error(`still drawing after ${timeout}ms`);
  }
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
