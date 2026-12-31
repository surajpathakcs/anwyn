// Films the components for launch: node tools/films/film.mjs <folder for the films> [name …]
// Build the library first (npm run build -w anwyn). Needs ffmpeg and Microsoft Edge.
//
// The page plays at a quarter of its speed while it is filmed, and the film is put back to full speed. So every one of
// the 60 pictures a second is a real one, however slow the computer is.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, readFileSync, existsSync, readdirSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const SPEED = 0.25;
const FPS = 60;
const root = fileURLToPath(new URL("../../", import.meta.url));
const here = join(root, "tools/films/");
const [out, ...asked] = process.argv.slice(2);
if (!out) throw new Error("Say which folder the films go in.");
mkdirSync(out, { recursive: true });

/** Everything a page can tell the time by, slowed from the moment it's told to. CSS is slowed by the browser, below. */
function slowTime() {
  let speed = 1;
  const now = performance.now.bind(performance);
  const date = Date.now;
  let from = now();
  let shown = from; // what the page's clock said at `from`
  const slow = (t) => shown + (t - from) * speed;
  const ahead = date() - from;
  window.setSpeed = (next) => {
    const t = now();
    [shown, from, speed] = [slow(t), t, next];
  };
  performance.now = () => slow(now());
  Date.now = () => Math.round(ahead + slow(now()));
  const frame = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (call) => frame((t) => call(slow(t)));
  for (const name of ["setTimeout", "setInterval"]) {
    const real = window[name].bind(window);
    window[name] = (call, ms = 0, ...rest) => real(call, ms / speed, ...rest);
  }
  const stamp = Object.getOwnPropertyDescriptor(Event.prototype, "timeStamp").get;
  Object.defineProperty(Event.prototype, "timeStamp", {
    get() {
      return slow(stamp.call(this));
    },
  });
}

/** The pointer: the real one isn't in the picture. */
function drawHand() {
  const hand = document.createElement("div");
  hand.id = "hand";
  hand.innerHTML =
    '<svg viewBox="0 0 26 32"><path d="M4 3v21l5.300-4.900 3.500 8 3.700-1.600-3.500-7.900h7.200z" fill="#111" stroke="#fff" stroke-width="1.800" stroke-linejoin="round"/></svg>';
  hand.popover = "manual";
  document.body.append(hand);
  // Lists and dialogs open above everything, so the pointer goes above them again.
  const lift = () => {
    if (hand.matches(":popover-open")) hand.hidePopover();
    if (hand.isConnected) hand.showPopover();
  };
  lift();
  addEventListener("toggle", (event) => event.target !== hand && event.newState === "open" && lift(), true);
  let [x, y, scale] = [-60, -60, 1];
  const put = () => (hand.style.transform = `translate(${x - 4}px, ${y - 3}px) scale(${scale})`);
  put();
  const follow = (event) => {
    [x, y] = [event.clientX, event.clientY];
    put();
  };
  addEventListener("pointermove", follow, true);
  addEventListener("pointerdown", () => ((scale = 0.86), put()), true);
  addEventListener("pointerup", () => ((scale = 1), put()), true);
}

/** What a hand can do. Times are in seconds of the finished film. */
function handOf(page) {
  let at = { x: 0, y: 0 };
  const wait = (seconds) => page.waitForTimeout((seconds * 1000) / SPEED);
  const pointOf = async (to, dx = 0, dy = 0) => {
    if ("x" in to) return to;
    const box = await to.boundingBox();
    if (!box) throw new Error(`Not in the picture: ${to}`);
    return { x: box.x + box.width / 2 + dx, y: box.y + box.height / 2 + dy };
  };
  const smooth = (part) => part * part * part * (part * (part * 6 - 15) + 10);
  const move = async (to, seconds = 0.6, dx = 0, dy = 0, ease = smooth) => {
    const [from, end] = [at, await pointOf(to, dx, dy)];
    const long = Math.hypot(end.x - from.x, end.y - from.y);
    const bend = Math.min(40, long * 0.08);
    const began = performance.now();
    for (let part = 0; part < 1;) {
      part = Math.min(1, ((performance.now() - began) * SPEED) / 1000 / seconds);
      const eased = ease(part);
      const off = Math.sin(eased * Math.PI) * bend;
      const [ux, uy] = long ? [(end.y - from.y) / long, -(end.x - from.x) / long] : [0, 0];
      at = { x: from.x + (end.x - from.x) * eased + ux * off, y: from.y + (end.y - from.y) * eased + uy * off };
      await page.mouse.move(at.x, at.y);
      await page.waitForTimeout(12);
    }
  };
  const press = async (seconds = 0.09) => {
    await page.mouse.down();
    await wait(seconds);
    await page.mouse.up();
  };
  return {
    page,
    wait,
    move,
    press,
    /** Moves, and is still at speed when it gets there. */
    fling: (to, seconds) => move(to, seconds, 0, 0, (part) => part ** 1.6),
    start: async (x, y) => {
      at = { x, y };
      await page.mouse.move(x, y);
    },
    click: async (to, seconds, dx, dy) => {
      await move(to, seconds, dx, dy);
      await wait(0.08);
      await press();
    },
    type: async (words) => {
      for (const letter of words) {
        await page.keyboard.type(letter);
        await wait(0.075 + (letter.charCodeAt(0) % 5) * 0.012);
      }
    },
    next: async () => {
      await page.evaluate(() => document.getElementById("next-scene").click());
      await wait(0.55);
    },
  };
}

const films = {
  button: {
    view: [960, 540],
    async play({ page, start, move, click, press, wait, next }) {
      await start(700, 420);
      await wait(0.5);
      await click(page.getByRole("button", { name: "Save changes" }), 0.7, 95, 34);
      await wait(2.3);
      await next();
      const liquid = page.getByRole("button", { name: "Come on in" });
      await move(liquid, 0.5, 40, 34);
      await wait(1);
      await move({ x: 740, y: 430 }, 0.55);
      await wait(0.7);
      await next();
      await move(page.getByRole("button", { name: /Hold to delete/ }), 0.55, 105, 34);
      await press(1.35);
      await wait(1.9);
      await next();
      const knob = page.getByRole("button", { name: /Slide to pay/ });
      await move(knob, 0.6);
      const box = await page.locator(".scene > *").boundingBox();
      await page.mouse.down();
      await move({ x: box.x + box.width - 12, y: box.y + box.height / 2 }, 0.75);
      await page.mouse.up();
      await wait(2);
    },
  },
  combobox: {
    view: [960, 540],
    async play({ page, start, click, type, wait, move }) {
      const field = page.getByRole("combobox");
      const option = (name) => page.getByRole("option", { name });
      await start(780, 400);
      await wait(0.4);
      await click(field, 0.6);
      await wait(0.6);
      await click(option(/Walking boots/), 0.5);
      await wait(0.75);
      await click(option(/A map/), 0.4);
      await wait(0.75);
      await type("fla");
      await wait(0.45);
      await click(option(/flask/), 0.45);
      await wait(1);
      await click(option(/packed lunch/), 0.5);
      await wait(0.9);
      await click(page.getByRole("button", { name: /Remove A map/ }), 0.7);
      await wait(0.8);
      await move({ x: 800, y: 440 }, 0.6);
      await wait(0.4);
    },
  },
  "data-table": {
    view: [1120, 630],
    async play({ page, start, click, type, wait, move }) {
      await start(980, 575);
      await wait(0.7);
      await click(page.getByRole("searchbox").or(page.getByPlaceholder("Search")).first(), 0.75);
      await wait(0.2);
      await type("weber");
      await wait(1.1);
      await click(
        page
          .getByRole("columnheader", { name: /Status/ })
          .getByRole("button")
          .first(),
        0.7,
      );
      await wait(1);
      const due = page.locator("tbody tr").filter({ hasText: "Due" }).getByRole("checkbox");
      for (let at = 0; at < (await due.count()); at += 1) await click(due.nth(at), at ? 0.4 : 0.7);
      await wait(0.6);
      await click(page.getByRole("button", { name: "Mark as paid" }), 0.75);
      await wait(1.5);
      await move({ x: 990, y: 585 }, 0.6);
      await wait(0.3);
    },
  },
  develop: {
    view: [1120, 630],
    before: 6,
    async play({ page, start, move, fling, wait }) {
      await start(1040, 560);
      await wait(2.6);
      const photo = (name) => page.getByRole("img", { name });
      for (const [name, by, seconds] of [
        ["A waterfall in a green gorge", { x: 230, y: 210 }, 0.4],
        ["Snow on steep mountains", { x: -330, y: 190 }, 0.42],
      ]) {
        await move(photo(name), 0.7);
        const box = await photo(name).boundingBox();
        await page.mouse.down();
        await wait(0.25);
        await fling({ x: box.x + box.width / 2 + by.x, y: box.y + box.height / 2 + by.y }, seconds);
        await page.mouse.up();
        await wait(1.3);
      }
      await move({ x: 1040, y: 570 }, 0.6);
      await wait(1.4);
    },
  },
};

const bundle = await build({
  entryPoints: [join(here, "stage.tsx")],
  bundle: true,
  write: false,
  outdir: here,
  jsx: "automatic",
  minify: true,
  logLevel: "error",
  external: ["/geist.woff2", "/samples/*"],
  define: { "process.env.NODE_ENV": '"production"' },
});
const [script, styles] = [".js", ".css"].map((end) => bundle.outputFiles.find(({ path }) => path.endsWith(end)).text);
const fontFolder = join(root, "node_modules/next/dist/next-devtools/server/font");
const fontFile = existsSync(fontFolder)
  ? readdirSync(fontFolder).find((name) => /^geist-latin\.woff2$/.test(name))
  : null;
if (!fontFile) console.warn("Geist wasn't found, so the films use the computer's own font.");

const page = `<!doctype html><html lang="en-GB" class="light"><meta charset="utf-8"><title>Film</title><link rel="stylesheet" href="/stage.css"><body><div id="root"></div><script type="module" src="/stage.js"></script></body></html>`;
const types = { ".js": "text/javascript", ".css": "text/css", ".jpg": "image/jpeg", ".woff2": "font/woff2" };
const server = createServer((request, answer) => {
  const { pathname } = new URL(request.url, "http://localhost");
  const body =
    pathname === "/"
      ? page
      : pathname === "/stage.js"
        ? script
        : pathname === "/stage.css"
          ? styles
          : pathname === "/geist.woff2" && fontFile
            ? readFileSync(join(fontFolder, fontFile))
            : /^\/samples\/[\w-]+\.jpg$/.test(pathname)
              ? readFileSync(join(root, "apps/docs/public", pathname))
              : null;
  answer.writeHead(body === null ? 404 : 200, { "content-type": types[extname(pathname)] ?? "text/html" });
  answer.end(body);
}).listen(0);
await once(server, "listening");

async function shoot(name) {
  const { view, before = 0.8, play } = films[name];
  const [width, height] = view;
  // The scale is given to the browser itself: a page only told to pretend to it is filmed at half the size.
  const scale = `--force-device-scale-factor=${1920 / width}`;
  const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", scale] });
  const context = await browser.newContext({ viewport: null });
  const tab = await context.newPage();
  tab.on("pageerror", (error) => console.error(name, error.message));
  await tab.addInitScript(slowTime);
  const devtools = await context.newCDPSession(tab);
  await devtools.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 0, mobile: false });
  await tab.goto(`http://localhost:${server.address().port}/?film=${name}`);
  await tab.evaluate(() => document.fonts.ready.then(() => undefined));
  await tab.waitForTimeout(before * 1000);
  await devtools.send("Animation.enable");
  await devtools.send("Animation.setPlaybackRate", { playbackRate: SPEED });
  await tab.evaluate((speed) => window.setSpeed(speed), SPEED);
  await tab.evaluate(drawHand);

  const pictures = [];
  devtools.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    pictures.push({ at: metadata.timestamp, data: Buffer.from(data, "base64") });
    void devtools.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  const began = Date.now() / 1000;
  await devtools.send("Page.startScreencast", { format: "jpeg", quality: 95, maxWidth: 1920, maxHeight: 1080 });
  const hand = handOf(tab);
  await play(hand);
  await tab.evaluate(() => {
    document.getElementById("hand").remove();
    const end = document.querySelector(".end");
    end.showPopover();
    end.getBoundingClientRect(); // so that it fades in from nothing
    end.dataset.on = "";
  });
  await hand.wait(2.4);
  const long = (Date.now() / 1000 - began) * SPEED;
  await devtools.send("Page.stopScreencast");
  await browser.close();

  const file = join(out, `anwyn-${name}.mp4`);
  const ffmpeg = spawn(
    "ffmpeg",
    // prettier-ignore
    ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(FPS), "-i", "-",
      "-vf", "scale=1920:1080:flags=lanczos+accurate_rnd+full_chroma_int:in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-crf", "16", "-preset", "slow",
      "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", file],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  let at = 0;
  for (let count = 0; count < long * FPS; count += 1) {
    const moment = began + count / FPS / SPEED;
    while (at + 1 < pictures.length && pictures[at + 1].at <= moment) at += 1;
    if (!ffmpeg.stdin.write(pictures[at].data)) await once(ffmpeg.stdin, "drain");
  }
  ffmpeg.stdin.end();
  const [code] = await once(ffmpeg, "close");
  if (code !== 0) throw new Error(`${name}: ffmpeg stopped with ${code}`);
  console.log(`${name}: ${long.toFixed(1)} s from ${pictures.length} pictures, ${file}`);
}

let failed = false;
for (const name of asked.length ? asked : Object.keys(films)) {
  if (!films[name]) throw new Error(`There is no film named ${name}: ${Object.keys(films).join(", ")}`);
  await shoot(name).catch((error) => {
    failed = true;
    console.error(name, error.message);
  });
}
server.close();
if (failed) process.exitCode = 1;
