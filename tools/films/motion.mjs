// Films the motion film: node tools/films/motion.mjs <file.mp4> [speed] [from second] [to second]
// The page is /frames/motion in the docs, served at FILM_URL. Needs ffmpeg and Microsoft Edge.
// It's taken the way launch.mjs takes the launch film: slowed down, larger than it ends up, and blended for blur.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { chromium } from "playwright-core";

const [file, speed = "0.035", first = "0", last = "16.6"] = process.argv.slice(2);
if (!file) throw new Error("Say which file the film goes in.");
const [SPEED, FROM, TO] = [Number(speed), Number(first), Number(last)];
const RATE = SPEED > 0.1 ? 80 : SPEED > 0.04 ? 240 : 480; // pictures a second handed to ffmpeg: more than it can take, and it stops
const url = process.env.FILM_URL ?? "http://localhost:3200/frames/motion";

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

/** Where the finger is: a soft round light, smaller while it presses. */
function drawTouch() {
  const touch = document.createElement("div");
  touch.id = "film-touch";
  touch.style.cssText =
    "position:fixed;left:-52px;top:-52px;width:104px;height:104px;border-radius:50%;z-index:99;pointer-events:none;background:rgb(255 255 255/.2);box-shadow:inset 0 0 0 3px rgb(255 255 255/.8),0 8px 30px rgb(0 0 0/.35);opacity:0;transition:opacity 160ms ease,scale 110ms ease";
  document.body.append(touch);
  addEventListener("pointermove", (e) => (touch.style.translate = `${e.clientX}px ${e.clientY}px`), true);
  addEventListener("pointerdown", () => (touch.style.scale = 0.78), true);
  addEventListener("pointerup", () => (touch.style.scale = 1), true);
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
await page.evaluate(drawTouch);
await devtools.send("Animation.enable");
await devtools.send("Animation.setPlaybackRate", { playbackRate: SPEED });
await page.evaluate((to) => window.setSpeed(to), SPEED);
const ffmpeg = spawn(
  "ffmpeg",
  // prettier-ignore
  ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(RATE), "-i", "-",
    "-vf", `scale=1920:1080:flags=lanczos+accurate_rnd+full_chroma_int:in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuv420p,tmix=frames=${RATE / 80},fps=60,gradfun=1.4:20,noise=c0s=3:c0f=t`,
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

// TRY=1 starts at the first second asked for, to look at a part. What the hand did before then isn't there.
const skip = process.env.TRY ? FROM : 0;
let hand = { x: 300, y: 540 };
const find = (selector) => page.locator(selector).first().boundingBox();
const show = (alpha) => page.evaluate((to) => (document.getElementById("film-touch").style.opacity = to), alpha);
const knob = await find("#motion-slide .anwyn-button-knob");
hand = { x: knob.x + knob.width / 2, y: knob.y + knob.height / 2 };
await page.mouse.move(hand.x, hand.y);
if (!skip) await show(1);
began = Date.now() / 1000 - skip / SPEED;
await page.evaluate((from) => window.action(from), skip);
const time = () => (Date.now() / 1000 - began) * SPEED;
const until = (t) => page.waitForTimeout(Math.max(0, ((t - time()) / SPEED) * 1000));
const soft = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const fling = (t) => t * t * (1.6 - 0.6 * t); // still quick when it lets go
/** From one second to another. What it goes to may still be moving with its picture, so then it's looked up all the way. */
async function move(to, from, at, ease = soft) {
  await until(from);
  const start = hand;
  for (let part = 0; part < 1;) {
    part = Math.min(1, Math.max(0, (time() - from) / (at - from)));
    const by = ease(part);
    const end = typeof to === "function" ? await to() : to;
    hand = { x: start.x + (end.x - start.x) * by, y: start.y + (end.y - start.y) * by };
    await page.mouse.move(hand.x, hand.y);
    await page.waitForTimeout(6);
  }
}
const down = async (at) => (await until(at), await page.mouse.down());
const middle = (box, dx = 0) => ({ x: box.x + box.width / 2 + dx, y: box.y + box.height / 2 });

/** The name, as a hand would write it, on a sheet of 500 by 200. */
const name = [
  [
    [56, 146],
    [72, 112],
    [92, 62],
    [101, 46],
    [107, 52],
    [112, 82],
    [119, 118],
    [127, 143],
  ],
  [
    [66, 112],
    [90, 106],
    [118, 104],
    [138, 103],
  ],
  [
    [150, 104],
    [151, 122],
    [147, 138],
    [148, 143],
    [152, 138],
    [153, 124],
    [163, 108],
    [175, 104],
    [180, 114],
    [179, 132],
    [185, 141],
    [196, 132],
    [204, 112],
    [206, 105],
    [204, 108],
    [203, 122],
    [206, 138],
    [216, 138],
    [226, 122],
    [231, 108],
    [229, 111],
    [229, 124],
    [232, 139],
    [242, 137],
    [252, 120],
    [254, 104],
    [262, 110],
    [276, 108],
    [284, 103],
    [282, 120],
    [287, 136],
    [298, 131],
    [309, 112],
    [312, 105],
    [311, 109],
    [309, 134],
    [299, 170],
    [283, 184],
    [273, 174],
    [287, 156],
    [315, 138],
    [333, 118],
    [339, 104],
    [339, 122],
    [334, 138],
    [335, 143],
    [339, 138],
    [341, 124],
    [352, 108],
    [364, 104],
    [369, 114],
    [367, 132],
    [374, 142],
    [391, 137],
    [417, 122],
    [455, 112],
  ],
].map((line) => line.map(([x, y]) => [x + (130 - y) * 0.28, y]));
/** A point of a line that passes smoothly through all of its places. */
function along(line, part) {
  const at = Math.min(line.length - 1.0001, part * (line.length - 1));
  const [i, t] = [Math.floor(at), at % 1];
  const get = (n) => line[Math.min(line.length - 1, Math.max(0, n))];
  return [0, 1].map((k) => {
    const [a, b, c, d] = [get(i - 1)[k], get(i)[k], get(i + 1)[k], get(i + 2)[k]];
    return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
  });
}
async function write(line, from, at) {
  const box = await find("#motion-sign .anwyn-signature-bed");
  const put = async (part) => {
    const [x, y] = along(line, part);
    hand = { x: box.x + (x / 500) * box.width, y: box.y + (y / 200) * box.height };
    await page.mouse.move(hand.x, hand.y);
  };
  await until(from - 0.03);
  await put(0);
  await down(from);
  for (let part = 0; part < 1;) {
    part = Math.min(1, Math.max(0, (time() - from) / (at - from)));
    await put(part * 0.8 + soft(part) * 0.2);
    await page.waitForTimeout(6);
  }
  await page.mouse.up();
}

const at =
  (selector, side = 0) =>
  async () => {
    const box = await find(selector);
    return middle(box, box.width * side);
  };
const drag = async (to, from, end, ease) => {
  await page.mouse.down();
  await move(to, from, end, ease);
  await page.mouse.up();
};
const scenes = [
  [
    0.8,
    async () => {
      await down(0.1);
      await drag(at("#motion-slide .anwyn-button-slide", 0.45), 0.16, 0.68);
    },
  ],
  [
    1.5,
    async () => {
      await move(at("#motion-switch .anwyn-switch-face", -0.2), 1.08, 1.32);
      await drag(at("#motion-switch .anwyn-switch-face", 0.25), 1.33, 1.46);
    },
  ],
  [
    3.05,
    async () => {
      await move(at("#motion-slider .anwyn-slider-thumb"), 2, 2.26);
      await drag({ x: 1790, y: hand.y }, 2.28, 3.02);
    },
  ],
  [
    4.57,
    async () => {
      await move(at("#motion-compare .anwyn-compare-handle"), 3.2, 3.37);
      await drag({ x: 60, y: 560 }, 3.42, 4.55);
    },
  ],
  [
    5.27,
    async () => {
      await move({ x: 1560, y: 690 }, 4.65, 4.91);
      await drag({ x: 380, y: 700 }, 4.93, 5.19, fling);
    },
  ],
  [
    5.77,
    async () => {
      await move({ x: 1600, y: 720 }, 5.23, 5.45);
      await drag({ x: 300, y: 700 }, 5.47, 5.7, fling);
    },
  ],
  [
    7.07,
    async () => {
      await move({ x: 1560, y: 540 }, 6.19, 6.49);
      await drag({ x: 130, y: 536 }, 6.51, 6.99);
    },
  ],
  [
    8.62,
    async () => {
      await move(at("#motion-sort .anwyn-sortable-row:last-child .anwyn-sortable-handle"), 7.29, 7.63);
      const top = await find("#motion-sort .anwyn-sortable-row:first-child .anwyn-sortable-handle");
      await drag({ x: hand.x + 10, y: top.y + top.height / 2 - 14 }, 7.67, 8.42);
      await show(0);
    },
  ],
  [
    10.57,
    async () => {
      await move({ x: 780, y: 520 }, 9.67, 9.83);
      await show(1);
      await until(9.93);
      await drag({ x: 1640, y: 560 }, 9.95, 10.33, fling);
      await until(10.47);
      await show(0);
    },
  ],
  [11.95, () => write(name[0], 11.55, 11.93)],
  [12.2, () => write(name[1], 12.01, 12.17)],
  [13.8, () => write(name[2], 12.27, 13.75)],
];
for (const [ends, play] of scenes) {
  if (ends > TO) break;
  if (ends < skip) continue;
  if (skip && ends < 8) await show(1);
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
