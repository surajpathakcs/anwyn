// Films the match cut film: node tools/films/match.mjs <file.mp4> [speed] [from second] [to second]
// The page is /frames/match in the docs, served at FILM_URL. Needs ffmpeg and Microsoft Edge.
// It is filmed as launch.mjs is: slowed down, at half as big again, with several pictures laid over each other.
//
// The page says where the pointer is at every moment (window.hand), and a real mouse follows it: every press and drag
// is one that the components answer to by themselves.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { chromium } from "playwright-core";

const [file, speed = "0.03", first = "0", last = "20"] = process.argv.slice(2);
if (!file) throw new Error("Say which file the film goes in.");
const [SPEED, FROM, TO] = [Number(speed), Number(first), Number(last)];
const RATE = SPEED > 0.04 ? 240 : 480; // pictures a second handed to ffmpeg: more than it can take, and it stops
const url = process.env.FILM_URL ?? "http://localhost:3200/frames/match";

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
  // Not the time a frame comes with: slowing CSS slows that as well, and it would be slowed twice.
  window.requestAnimationFrame = (call) => frame(() => call(performance.now()));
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
  hand.innerHTML =
    '<svg viewBox="0 0 26 32" width="46"><path d="M4 3v21l5.300-4.900 3.500 8 3.700-1.600-3.500-7.900h7.200z" fill="#111" stroke="#fff" stroke-width="1.700" stroke-linejoin="round"/></svg>';
  hand.id = "match-hand";
  hand.style.cssText =
    "position:fixed;left:0;top:0;z-index:99;pointer-events:none;transform-origin:7px 5px;filter:drop-shadow(3px 7px 7px rgb(0 0 0/.28))";
  document.body.append(hand);
  let [x, y, scale] = [-90, -90, 1];
  const put = () => (hand.style.transform = `translate(${x - 7}px, ${y - 5}px) scale(${scale})`);
  put();
  addEventListener("pointermove", (event) => (([x, y] = [event.clientX, event.clientY]), put()), true);
  addEventListener("pointerdown", () => ((scale = 0.86), put()), true);
  addEventListener("pointerup", () => ((scale = 1), put()), true);
}

const browser = await chromium.launch({
  channel: "msedge",
  args: [
    "--use-angle=d3d11",
    "--enable-gpu",
    "--force-device-scale-factor=1.5",
    "--force-gpu-mem-available-mb=3000",
    "--num-raster-threads=4",
  ],
});
const context = await browser.newContext({ viewport: null });
const page = await context.newPage();
page.on("pageerror", (error) => console.error(error.message));
await page.addInitScript(slowTime);
const devtools = await context.newCDPSession(page);
await devtools.send("Emulation.setDeviceMetricsOverride", {
  width: 1920,
  height: 1080,
  deviceScaleFactor: 0,
  mobile: false,
});
await page.goto(url, { waitUntil: "domcontentloaded" });
await page.evaluate(() => document.fonts.ready.then(() => undefined));
await page.waitForTimeout(9000);
await page.evaluate(drawHand);
await devtools.send("Animation.enable");
await devtools.send("Animation.setPlaybackRate", { playbackRate: SPEED });
await page.evaluate((to) => window.setSpeed(to), SPEED);
const ffmpeg = spawn(
  "ffmpeg",
  // prettier-ignore
  ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(RATE), "-i", "-",
    "-vf", `scale=1920:1080:flags=lanczos+accurate_rnd+full_chroma_int:in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuv420p,tmix=frames=${RATE / 80},fps=60`,
    "-c:v", "libx264", "-crf", "14", "-preset", "medium", "-colorspace", "bt709", "-color_primaries", "bt709",
    "-color_trc", "bt709", "-movflags", "+faststart", file],
  { stdio: ["pipe", "inherit", "inherit"] },
);

let began = 0;
let count = 0;
let taken = 0;
let held = null;
/** Hands on the last picture for as long as it was the newest one. */
const pour = (until) => {
  if (!held || !began) return;
  for (; FROM + count / RATE < Math.min(until, TO); count += 1) ffmpeg.stdin.write(held);
};
devtools.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
  const at = (metadata.timestamp - began) * SPEED;
  if (began && at >= FROM) pour(at);
  held = Buffer.from(data, "base64");
  taken += 1;
  void devtools.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
});
await devtools.send("Page.startScreencast", { format: "jpeg", quality: 94, maxWidth: 2880, maxHeight: 1620 });

// TRY=1 starts at the first second asked for, to look at a part. What was pressed before then isn't.
const skip = process.env.TRY ? FROM : 0;
await page.mouse.move(1062, 598);
began = Date.now() / 1000 - skip / SPEED;
await page.evaluate((from) => window.action(from), skip);
let [down, on] = [false, true];
while ((Date.now() / 1000 - began) * SPEED < TO + 0.02) {
  const hand = await page.evaluate(() => ({ ...window.hand }));
  if (hand.on !== on) {
    on = hand.on;
    await page.evaluate((shown) => (document.getElementById("match-hand").style.opacity = shown ? 1 : 0), on);
  }
  // Out of the picture it's out of the way too, or what it's over would answer to it.
  await page.mouse.move(...(on ? [hand.x, hand.y] : [30, 30]));
  if (hand.down !== down) {
    down = hand.down;
    await (down ? page.mouse.down() : page.mouse.up());
  }
  await page.waitForTimeout(8);
}
await devtools.send("Page.stopScreencast");
pour(TO);
await browser.close();
ffmpeg.stdin.end();
const [code] = await once(ffmpeg, "close");
if (code !== 0) throw new Error(`ffmpeg stopped with ${code}`);
console.log(`${file}: ${count / RATE} s from ${taken} pictures`);
