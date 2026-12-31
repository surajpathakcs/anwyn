// Films the launch film: node tools/films/launch.mjs <file.mp4> [speed] [from second] [to second]
// The page is /frames/launch in the docs, served at FILM_URL. Needs ffmpeg and Microsoft Edge.
//
// Every picture is taken at half as big again and scaled down, so that small words stay sharp.
// The page plays at a twentieth of its speed while it's filmed. Eight pictures are taken for each one in the film, and
// six of them are laid over each other, so what moves fast is blurred as a real camera would blur it.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { chromium } from "playwright-core";

const [file, speed = "0.03", first = "0", last = "28.5"] = process.argv.slice(2);
if (!file) throw new Error("Say which file the film goes in.");
const [SPEED, FROM, TO] = [Number(speed), Number(first), Number(last)];
const RATE = SPEED > 0.04 ? 240 : 480; // pictures a second handed to ffmpeg: more than it can take, and it stops
const url = process.env.FILM_URL ?? "http://localhost:3201/frames/launch";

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
  hand.id = "film-hand";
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
// The chat's made-up server answers at an even pace, twice as fast, so the answer is there while the camera is.
await page.evaluate(() => {
  const every = window.setInterval;
  window.setInterval = (call, ms, ...rest) => every(call, ms === 90 ? 45 : ms, ...rest);
  Math.random = () => 0.3;
});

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

const box = await page.locator("#film-hero").getByRole("button").boundingBox();
let hand = { x: box.x + box.width * 0.78, y: box.y + box.height * 0.72 }; // it opens with the hand already there
await page.mouse.move(hand.x, hand.y);
// TRY=1 starts at the first second asked for, to look at a part. What the hand did before then isn't there.
const skip = process.env.TRY ? FROM : 0;
began = Date.now() / 1000 - skip / SPEED;
await page.evaluate((from) => window.action(from), skip);
const time = () => (Date.now() / 1000 - began) * SPEED;
const until = (t) => page.waitForTimeout(Math.max(0, ((t - time()) / SPEED) * 1000));
const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10);
/** Moves so that it arrives at `at`. The camera moves too, so where it's going is looked up all the way. */
async function move(to, at, long = 0.7, dx = 0, dy = 0) {
  await until(at - long);
  await page.evaluate(() => (document.getElementById("film-hand").style.opacity = 1));
  const from = hand;
  for (let part = 0; part < 1;) {
    part = Math.min(1, Math.max(0, (time() - at + long) / long));
    const box = "x" in to ? null : await to.boundingBox();
    const end = box ? { x: box.x + box.width / 2 + dx, y: box.y + box.height / 2 + dy } : to;
    const by = smooth(part);
    const bend = Math.sin(by * Math.PI) * Math.min(50, Math.hypot(end.x - from.x, end.y - from.y) * 0.07);
    hand = { x: from.x + (end.x - from.x) * by + bend, y: from.y + (end.y - from.y) * by - bend };
    await page.mouse.move(hand.x, hand.y);
    await page.waitForTimeout(10);
  }
  // The page isn't told about moves below its edge, so the hand would wait there in sight.
  if (hand.y > 1080) await page.evaluate(() => (document.getElementById("film-hand").style.opacity = 0));
}
async function press(long = 0.1) {
  await page.mouse.down();
  await page.waitForTimeout((long / SPEED) * 1000);
  await page.mouse.up();
}
const on = (card) => page.locator(`#film-${card}`);
const away = { x: 1500, y: 1190 };

const save = on("hero").getByRole("button");
const scenes = [
  [0.4, async () => (await until(0.28), await press(0.08))],
  [4.1, async () => (await until(3.8), await press(0.08))],
  [5.8, () => move(away, 5.8, 0.6)],
  [
    8.3,
    async () => (
      await move(on("chat").getByRole("button", { name: "Can we bring the dog?" }), 7.92, 0.6, 30, 14),
      await press(0.07)
    ),
  ],
  [9.9, () => move(away, 9.9, 0.6)],
  [
    10.9,
    async () => (
      await move(on("booking").getByRole("button", { name: /17/ }).first(), 10.7, 0.6, 8, 8),
      await press(0.07)
    ),
  ],
  [
    11.6,
    async () => (
      await move(
        on("booking")
          .getByRole("button", { name: /11:00|14:00/ })
          .first(),
        11.6,
        0.4,
        20,
        8,
      ),
      await press(0.07)
    ),
  ],
  [12.7, () => move({ x: 900, y: 1190 }, 12.7, 0.5)],
  [13.4, async () => (await move(on("chart").getByRole("tab", { name: "Bars" }), 13.2, 0.5, 8, 8), await press(0.07))],
  [14, () => move(on("chart"), 14, 0.5, 60, 70)],
  [15.1, () => move({ x: 900, y: 1190 }, 15.1, 0.5)],
  [
    16.6,
    async () => {
      await move(on("board").getByText("Mend the gutter over the porch").first(), 15.75, 0.55, 10, 6);
      await page.mouse.down();
      await move(on("board").getByText("Turn over the herb beds").first(), 16.5, 0.65, 10, 34);
      await page.mouse.up();
    },
  ],
  [17.6, () => move(away, 17.6, 0.6)],
  [
    23.1,
    async () => (
      await move(
        on("theme-switch").getByRole("switch").or(on("theme-switch").getByRole("button")).first(),
        22.85,
        0.7,
        40,
        40,
      ),
      await until(22.95),
      await press(0.07)
    ),
  ],
  [24.3, () => move(away, 24.3, 0.6)],
];
for (const [ends, play] of scenes) {
  if (ends > TO) break;
  if (ends < skip) continue;
  await play().catch((error) => console.error(`${ends}: ${error.message.slice(0, 300)}`));
}
await until(TO + 0.1);
await devtools.send("Page.stopScreencast");
pour(TO);
await browser.close();
ffmpeg.stdin.end();
const [code] = await once(ffmpeg, "close");
if (code !== 0) throw new Error(`ffmpeg stopped with ${code}`);
console.log(`${file}: ${count / RATE} s from ${taken} pictures`);
