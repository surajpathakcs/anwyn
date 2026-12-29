#!/usr/bin/env node
// Watches one movement on a page: its size on every painted frame, and a sheet of stills in slow motion.
// Needs Node 20 and Playwright (`playwright` or `playwright-core`) in the project it's run from, and Chrome.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

const HELP = `
node watch.mjs <url> --watch <css selector> --do <step> [--do <step> …]

The LAST step is the one that is watched. The others get there. It is played once unwatched first, to warm up.

Steps   press:Share            press the button, link or tab with exactly that name
        click:<css selector>   press anything else
        type:Name=Website      fill the field labelled Name
        key:Escape             press a key
        wait:500               wait, in ms

Options --then 120:press:Close     another step, that many ms into the movement
        --expect-still             it should NOT move, because something beside it does
        --width 390 --height 780   the window (1200 x 900)
        --dark                     dark colour scheme
        --reduced                  reduced motion: expect one step, straight there
        --stills 8                 how many stills (0 for none)
        --out <folder>             where the sheet goes (motion-check)
        --wait 3000                the longest to wait for the movement to begin, in ms
`;

const { values: opt, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    watch: { type: "string" },
    do: { type: "string", multiple: true },
    then: { type: "string" },
    "expect-still": { type: "boolean", default: false },
    width: { type: "string", default: "1200" },
    height: { type: "string", default: "900" },
    stills: { type: "string", default: "8" },
    out: { type: "string", default: "motion-check" },
    wait: { type: "string", default: "3000" },
    dark: { type: "boolean", default: false },
    reduced: { type: "boolean", default: false },
    help: { type: "boolean", default: false },
  },
});
const url = positionals[0];
if (opt.help || !url || !opt.watch || !opt.do?.length) {
  console.log(HELP);
  process.exit(opt.help ? 0 : 2);
}

const need = createRequire(join(process.cwd(), "package.json"));
const playwright = ["playwright", "playwright-core", "@playwright/test"].reduce((found, name) => {
  if (found) return found;
  try {
    return need(name);
  } catch {
    return null;
  }
}, null);
if (!playwright) {
  console.error(
    "Playwright isn't in this folder. To leave the project alone, put it in one of your own: npm i playwright-core. Then run this from there.",
  );
  process.exit(2);
}

const patience = Number(opt.wait);
const before = opt.do.slice(0, -1);
const last = opt.do[opt.do.length - 1];

/** A real click waits until its target is still, which is too late to interrupt anything. */
const press = (target, isMoving) => (isMoving ? target.dispatchEvent("click") : target.click());

async function step(page, text, isMoving = false) {
  const at = text.indexOf(":");
  const [kind, what] = [text.slice(0, at), text.slice(at + 1)];
  if (kind === "press") {
    const named = ["button", "link", "tab", "menuitem"].map((role) =>
      page.getByRole(role, { name: what, exact: true }),
    );
    await press(named.reduce((all, one) => all.or(one)).first(), isMoving);
  } else if (kind === "click") await press(page.locator(what).first(), isMoving);
  else if (kind === "type") {
    const eq = what.indexOf("=");
    await page
      .getByLabel(what.slice(0, eq))
      .first()
      .fill(what.slice(eq + 1));
  } else if (kind === "key") await page.keyboard.press(what);
  else if (kind === "wait") await page.waitForTimeout(Number(what));
  else throw new Error(`"${text}" isn't a step. They look like press:Share`);
}

/** The watched step, and the one that interrupts it. Slowed down, that comes later too. */
async function play(page, rate = 1) {
  await step(page, last);
  if (!opt.then) return;
  const at = opt.then.indexOf(":");
  await page.waitForTimeout(Number(opt.then.slice(0, at)) / rate);
  await step(page, opt.then.slice(at + 1), true);
}

/** Until nothing is moving, other than what never stops. */
const still = (page) =>
  page.waitForFunction(
    () =>
      document
        .getAnimations()
        .every((a) => a.playState !== "running" || a.effect?.getComputedTiming().endTime === Infinity),
    null,
    { timeout: 10_000 },
  );

async function open(browser) {
  const page = await browser.newPage({
    viewport: { width: Number(opt.width), height: Number(opt.height) },
    colorScheme: opt.dark ? "dark" : "light",
    reducedMotion: opt.reduced ? "reduce" : "no-preference",
  });
  page.setDefaultTimeout(10_000);
  page.on("pageerror", (error) => console.log(`! error on the page: ${error.message}`));
  await page.goto(url, { waitUntil: "load" });
  await page.waitForTimeout(800); // so that the page's own scripts have started
  for (const one of before) {
    await step(page, one);
    await page.waitForTimeout(150);
    await still(page);
  }
  return page;
}

/** The size on every frame as it was painted. Read inside requestAnimationFrame, it can be one nobody ever saw. */
async function trace(browser) {
  const page = await open(browser);
  await page.evaluate((selector) => {
    const log = [];
    const channel = new MessageChannel(); // its message comes after the paint
    channel.port1.onmessage = () => {
      const el = document.querySelector(selector);
      const box = el?.getBoundingClientRect();
      const round = (n) => Math.round(n * 10) / 10;
      const cut = el ? getComputedStyle(el).clipPath : "";
      const seen = el ? [el, ...el.children].map((one) => Number(getComputedStyle(one).opacity)) : [];
      log.push(
        box && (box.width || box.height) // closed or hidden, it has no size: it isn't there
          ? {
              t: performance.now(),
              x: round(box.x),
              y: round(box.y),
              w: round(box.width),
              h: round(box.height),
              cut,
              seen,
            }
          : { t: performance.now() },
      );
      requestAnimationFrame(next);
    };
    const next = () => channel.port2.postMessage(0);
    next();
    window.__motion = log;
  }, opt.watch);
  await page.waitForTimeout(100);
  const start = await page.evaluate(() => performance.now());
  await play(page);
  // Until it has changed, and then been the same for 400ms.
  await page
    .waitForFunction(
      ({ start, patience }) => {
        const log = window.__motion;
        const face = ({ t: _, ...rest }) => JSON.stringify(rest);
        let changed = 0;
        for (let i = 1; i < log.length; i++)
          if (log[i].t > start && face(log[i]) !== face(log[i - 1])) changed = log[i].t;
        const now = performance.now();
        return changed ? now - changed > 400 : now - start > patience;
      },
      { start, patience },
      { timeout: patience + 10_000 },
    )
    .catch(() => console.log("! it was still moving when the watch gave up"));
  const log = await page.evaluate((from) => window.__motion.filter(({ t }) => t > from - 50), start);
  await page.close();
  return log;
}

function report(log) {
  const seen = log.filter((frame) => "h" in frame);
  if (!seen.length) return console.log(`Nothing matched ${opt.watch}.`);
  if (!("h" in log[0])) console.log("It wasn't there before the last step: these are its sizes from when it came.");
  if (!("h" in log[log.length - 1])) console.log("It has gone by the end: these are its sizes until it left.");
  for (const [name, side] of [
    ["height", "h"],
    ["width", "w"],
    ["top", "y"],
    ["left", "x"],
  ]) {
    const values = seen.map((frame) => frame[side]);
    const way = Math.max(...values) - Math.min(...values);
    if (way < 1) continue;
    let big = 0; // in one frame that was drawn on time
    let missed = 0; // all of the way that went by in late frames
    let late = 0; // in one that wasn't: the computer was busy, which says nothing about the movement
    let turns = 0;
    let heading = 0;
    let first = 0;
    let end = 0;
    for (let i = 1; i < seen.length; i++) {
      const by = values[i] - values[i - 1];
      if (!by) continue;
      first ||= seen[i - 1].t;
      end = seen[i].t;
      if (seen[i].t - seen[i - 1].t > 25 && Math.abs(by) < way * 0.95) {
        late = Math.max(late, Math.abs(by));
        missed += Math.abs(by);
      } else big = Math.max(big, Math.abs(by));
      if (Math.abs(by) >= 1) {
        if (heading && Math.sign(by) !== heading) turns++;
        heading = Math.sign(by);
      }
    }
    const share = Math.round((big / way) * 100);
    const verdict = opt.reduced
      ? share > 80
        ? "straight there, as it should be"
        : "IT STILL MOVES, though reduced motion is on"
      : share < 25
        ? missed > way * 0.4
          ? "CAN'T TELL, most of it went by in dropped frames"
          : "smooth"
        : share > 80
          ? "IT SNAPS"
          : "a visible jump";
    console.log(
      `${name.padEnd(6)} ${values[0]} → ${values[values.length - 1]}px in ${Math.round(end - first)}ms, ` +
        `${new Set(values).size} sizes, biggest step ${big.toFixed(1)}px (${share}% of the way): ${verdict}` +
        (late > big ? ` (frames were dropped, one of them ${late.toFixed(1)}px: run it again to be sure)` : "") +
        (turns ? `, and it turned back ${turns} time${turns > 1 ? "s" : ""}` : ""),
    );
  }
  const cuts = new Set(seen.map(({ cut }) => cut));
  if (cuts.size > 1) console.log(`cut    its clip-path took ${cuts.size} shapes: look at the stills for those`);
  for (let i = 1; i < seen.length && !opt.reduced; i++) {
    const [was, is] = [seen[i - 1].seen, seen[i].seen];
    if (was.length !== is.length || seen[i].t - seen[i - 1].t > 40) continue;
    const at = is.findIndex((one, part) => Math.abs(one - was[part]) > 0.6);
    if (at < 0) continue;
    console.log(
      `fade   ${at ? `its child ${at}` : "it"} went from ${was[at].toFixed(2)} to ${is[at].toFixed(2)} opacity in one frame: A FLASH`,
    );
    break;
  }
  const box = ({ x, y, w, h, cut }) => [x, y, w, h, cut].join();
  if (new Set(seen.map(box)).size === 1)
    console.log(
      opt["expect-still"] ? "It stayed still, as it should." : "Its box never changed. Is this the element that moves?",
    );
  else if (opt["expect-still"]) console.log("IT MOVED, and should have stayed still.");
}

/** The same again, eight times slower, photographed on the way. */
async function stills(browser, count) {
  const page = await open(browser);
  const session = await page.context().newCDPSession(page);
  await session.send("Animation.enable");
  await session.send("Animation.setPlaybackRate", { playbackRate: 0.12 });
  const time = () =>
    page.evaluate(() => {
      const moving = document
        .getAnimations()
        .filter((a) => a.playState === "running" && a.effect?.getComputedTiming().endTime !== Infinity);
      return moving.length ? Math.max(...moving.map((a) => Number(a.currentTime))) : null;
    });
  const doing = play(page, 0.12);
  const shots = [];
  const began = Date.now();
  let quiet = 0;
  while (Date.now() - began < patience + 15_000 && shots.length < 150) {
    const at = await time();
    if (at === null) {
      if (shots.length ? ++quiet > 3 : Date.now() - began > patience) break;
      await page.waitForTimeout(30);
      continue;
    }
    quiet = 0;
    shots.push({ at: Math.round(at), png: await page.screenshot({ animations: "allow" }) });
  }
  await doing;
  if (!shots.length) {
    await page.close();
    return console.log(
      "No stills: nothing moved with CSS or element.animate(). Scripts that draw by themselves aren't slowed.",
    );
  }
  shots.push({ at: "end", png: await page.screenshot() });
  await page.close();

  const most = Math.min(count, shots.length);
  const chosen = Array.from(
    { length: most },
    (_, i) => shots[Math.round((i * (shots.length - 1)) / Math.max(1, most - 1))],
  );
  const across = Number(opt.width) < 600 ? Math.min(8, most) : Math.min(4, most);
  const wide = Number(opt.width) < 600 ? 220 : 460;
  const sheet = await browser.newPage({ viewport: { width: across * (wide + 12) + 12, height: 400 } });
  await sheet.setContent(
    `<body style="margin:0;padding:12px;display:grid;grid-template-columns:repeat(${across},${wide}px);gap:12px;font:13px sans-serif;background:#ddd">${chosen
      .map(
        ({ at, png }) =>
          `<figure style="margin:0"><img style="width:100%;display:block" src="data:image/png;base64,${png.toString("base64")}"><figcaption style="padding:4px 0">${at === "end" ? "at the end" : `${at}ms`}</figcaption></figure>`,
      )
      .join("")}</body>`,
  );
  mkdirSync(opt.out, { recursive: true });
  const name = `${last.replace(/[^a-z0-9]+/gi, "-")}-${opt.width}${opt.dark ? "-dark" : ""}.png`.toLowerCase();
  const file = resolve(opt.out, name);
  await sheet.screenshot({ path: file, fullPage: true });
  await sheet.close();
  console.log(`stills ${file}`);
}

const browser = await playwright.chromium.launch({ channel: "chrome" }).catch(() => playwright.chromium.launch()); // or the one Playwright installed
try {
  const warm = await open(browser);
  await play(warm);
  await warm.waitForTimeout(700);
  await warm.close();
  report(await trace(browser));
  if (Number(opt.stills) > 0 && !opt.reduced) await stills(browser, Number(opt.stills));
} catch (error) {
  console.error(String(error.message).split("\n")[0]);
  process.exitCode = 1;
} finally {
  await browser.close();
}
