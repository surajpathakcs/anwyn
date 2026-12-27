// Photographs every piece's demo for the menu pages: public/pieces/<slug>-<light|dark>.webp.
// Each piece is measured, then framed whole: in the middle, as large as fits, with even room around it.
// Needs the docs running and Google Chrome:  node scripts/build-pictures.mjs [slug ...]
// DOCS_URL says where the docs are (default http://localhost:3000), CHANNEL which browser (default chrome).
// Run it when a demo changes its looks. What is particular to a piece is in poses.mjs.
import { mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";
import { poses } from "./poses.mjs";

const docs = fileURLToPath(new URL("../", import.meta.url));
const base = process.env.DOCS_URL ?? "http://localhost:3000";
const all = Object.keys(JSON.parse(readFileSync(`${docs}content/facts.json`, "utf8")).pieces);
const asked = process.argv.slice(2);
const queue = asked.length ? asked : all;
const out = `${docs}public/pieces/`;
mkdirSync(out, { recursive: true });

const AT_ONCE = 4; // more use up an ordinary computer's memory
const PICTURE = { width: 1120, height: 700 };
const FILL = { x: 0.86, y: 0.84 }; // how much of the picture a piece may take
const CLOSEST = 480; // the least the picture may span, in the page's pixels, so small pieces aren't blown up

const DEMO = "main > dl + *"; // what follows a page's header

const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: process.env.CHANNEL ?? "chrome" },
);
const failed = [];

/** The box round everything that can be seen in the pictured elements: words, pictures, edges and fills. */
function measure(flat) {
  const box = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  const add = (rect, clip) => {
    const left = Math.max(rect.left, clip.left);
    const right = Math.min(rect.right, clip.right);
    const top = Math.max(rect.top, clip.top);
    const bottom = Math.min(rect.bottom, clip.bottom);
    if (right - left < 2 || bottom - top < 2) return;
    box.left = Math.min(box.left, left);
    box.top = Math.min(box.top, top);
    box.right = Math.max(box.right, right);
    box.bottom = Math.max(box.bottom, bottom);
  };
  const clear = (colour) => /^(transparent|rgba\(.*, 0\))$|\/ 0\)$/.test(colour);
  const visit = (element, clip) => {
    const style = getComputedStyle(element);
    if (flat && element.matches(flat)) return add(element.getBoundingClientRect(), clip);
    if (style.display === "none" || Number(style.opacity) < 0.02) return;
    const rect = element.getBoundingClientRect();
    if (style.display !== "contents" && style.overflow !== "visible" && rect.width * rect.height <= 4) return;
    const seen = style.visibility !== "hidden";
    const bordered = ["Top", "Right", "Bottom", "Left"].some(
      (side) => parseFloat(style[`border${side}Width`]) > 0 && !clear(style[`border${side}Color`]),
    );
    const painted = !clear(style.backgroundColor) || style.backgroundImage !== "none" || bordered;
    if (seen && (painted || element.matches("img, svg, canvas, video, iframe, input, textarea"))) add(rect, clip);
    if (element.matches("svg")) return;
    const inner =
      style.overflow === "visible"
        ? clip
        : {
            left: Math.max(clip.left, rect.left),
            top: Math.max(clip.top, rect.top),
            right: Math.min(clip.right, rect.right),
            bottom: Math.min(clip.bottom, rect.bottom),
          };
    for (const child of element.childNodes) {
      if (child.nodeType === 1) visit(child, inner);
      if (child.nodeType === 3 && seen && child.data.trim()) {
        const range = document.createRange();
        range.selectNodeContents(child);
        for (const line of range.getClientRects()) add(line, inner);
      }
    }
  };
  const everywhere = { left: -Infinity, top: -Infinity, right: Infinity, bottom: Infinity };
  for (const element of document.querySelectorAll("[data-pictured]")) visit(element, everywhere);
  if (box.right < box.left) throw new Error("nothing to be seen");
  return { x: box.left, y: box.top, width: box.right - box.left, height: box.bottom - box.top };
}

/** Both pictures come from one page in one state, through one frame, so the piece doesn't move between light and dark. */
async function photograph(slug) {
  const pose = poses[slug] ?? {};
  const { act, find = DEMO, settle = 1800, wide = 620, css = "", closest = CLOSEST } = pose;
  const { also, opened, flat, at, again, bare = false, still = false, whole = false, before } = pose;
  const page = await browser.newPage({
    viewport: whole
      ? { width: whole, height: Math.round((whole * PICTURE.height) / PICTURE.width) }
      : { width: Math.max(1500, wide + 500), height: 1300 },
    deviceScaleFactor: whole ? 1 : 2,
    colorScheme: "light",
  });
  try {
    if (still) await page.clock.install();
    if (at) await page.clock.setFixedTime(new Date(at));
    await page.goto(`${base}/${slug}`, { waitUntil: "load", timeout: 60_000 });
    // Only the piece: the page around it is hidden, and the column is as wide as the piece is to be.
    await page.addStyleTag({
      content: `:has(main) > :not(main, :has(main), script, style, dialog, [popover], :has([popover]), [class^=anwyn]), nextjs-portal { display: none !important }
        body :has(main) { display: block !important; max-width: none !important }
        * { scrollbar-width: none !important; caret-color: transparent !important }
        ::backdrop { background: none !important; backdrop-filter: none !important }
        [data-pictured]:is(.panel, .border) { background: none !important; border-color: transparent !important; box-shadow: none !important }
        main { visibility: hidden }
        [data-pictured] { visibility: visible }
        ${whole ? "" : `main { width: ${wide + 48}px !important; max-width: none !important; margin-inline: auto !important; padding-block: 400px 1000px !important }`}
        ${bare ? "[data-pictured] { background: none !important; border-color: transparent !important }" : ""}
        ${css}`,
    });
    const demo = page.locator(DEMO).first();
    const piece = page.locator(find).first();
    await piece.waitFor({ state: "attached", timeout: 15_000 });
    await piece.evaluate((element) => element.setAttribute("data-pictured", ""));
    if (before) await before(page, demo);
    if (!whole)
      await piece.evaluate((element) => {
        const { top, height } = element.getBoundingClientRect();
        const room = window.innerHeight;
        window.scrollBy({ top: top + Math.min(height, room * 0.8) / 2 - room / 2, behavior: "instant" });
      });
    await page.waitForTimeout(settle);
    if (act) await act(page, demo);
    if (opened) await piece.evaluate((element) => element.removeAttribute("data-pictured"));
    const mark = () =>
      page.locator(opened ?? also).evaluateAll((elements, demo) => {
        // The pages show a piece several times: only the demo's own, or what opened over the page.
        for (const element of elements)
          if (!element.closest("main") || element.closest(demo)) element.setAttribute("data-pictured", "");
      }, DEMO);
    if (also || opened) await mark();
    for (const frame of page.frames().slice(1))
      await frame.addStyleTag({ content: "nextjs-portal { display: none !important }" }).catch(() => {});
    await page.waitForTimeout(1200); // what opened has arrived
    if ((also || opened) && !(await page.locator(`:is(${opened ?? also})[data-pictured]:visible`).count()))
      throw new Error("it didn't open");
    // What keeps moving stays where it is until both are taken.
    if (still) await page.clock.pauseAt(await page.evaluate(() => Date.now() + 500));
    await page.evaluate(() => {
      for (const animation of document.getAnimations())
        if (animation.effect?.getComputedTiming().endTime === Infinity) animation.pause();
    });

    const frame = whole ? undefined : frameOf(await page.evaluate(measure, flat), closest);
    const { width: across, height: down } = page.viewportSize();
    if (frame && (frame.x < 0 || frame.y < 0 || frame.x + frame.width > across || frame.y + frame.height > down))
      throw new Error(`doesn't fit the window: ${JSON.stringify(frame)}`);
    const words = () => page.locator("[data-pictured]").allInnerTexts();
    const said = String(await words());
    const taken = {};
    for (const theme of ["light", "dark"]) {
      if (theme === "dark") {
        await page.emulateMedia({ colorScheme: "dark" });
        if (again) await again(page, demo);
        if (again && also) await mark();
        await page.waitForTimeout(900); // colours fade
      }
      taken[theme] = await page.screenshot({ clip: frame });
      if (String(await words()) !== said) throw new Error(`its words changed while the ${theme} picture was taken`);
      if (!frame) continue;
      const now = frameOf(await page.evaluate(measure, flat), closest);
      const moved = Object.keys(frame).filter((key) => Math.abs(now[key] - frame[key]) > 1);
      if (moved.length) throw new Error(`moved while the ${theme} picture was taken: ${moved.join(", ")}`);
    }
    for (const [theme, picture] of Object.entries(taken))
      await sharp(picture)
        .resize(PICTURE.width, PICTURE.height, { fit: "fill" })
        .webp({ quality: 82 })
        .toFile(`${out}${slug}-${theme}.webp`);
  } catch (error) {
    failed.push(slug);
    console.error(`${slug}: ${String(error).split("\n")[0]}`);
  } finally {
    await page.close();
  }
}

/** Where to look so the box is in the middle, as large as fits. */
function frameOf(box, closest) {
  const shape = PICTURE.width / PICTURE.height;
  const width = Math.max(box.width / FILL.x, (box.height / FILL.y) * shape, closest);
  const height = width / shape;
  return { x: box.x + (box.width - width) / 2, y: box.y + (box.height - height) / 2, width, height };
}

await Promise.all(
  Array.from({ length: AT_ONCE }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) await photograph(next);
  }),
);
await browser.close();
console.log(`pictures: ${failed.length ? `failed for ${failed.join(", ")}` : "all taken"}`);
process.exitCode = failed.length ? 1 : 0;
