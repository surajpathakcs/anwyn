// Photographs every piece's demo for the menu pages: public/pieces/<slug>-<light|dark>.webp.
// Needs the docs running and Google Chrome:  node scripts/build-pictures.mjs [slug ...]
// DOCS_URL says where the docs are (default http://localhost:3000). Run it when a demo changes its looks.
import { mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";
import { poses } from "./poses.mjs";

const docs = fileURLToPath(new URL("../", import.meta.url));
const base = process.env.DOCS_URL ?? "http://localhost:3000";
const all = Object.keys(JSON.parse(readFileSync(`${docs}content/facts.json`, "utf8")).pieces);
const asked = process.argv.slice(2);
const queue = (asked.length ? asked : all).flatMap((slug) => [
  [slug, "light"],
  [slug, "dark"],
]);
const out = `${docs}public/pieces/`;
mkdirSync(out, { recursive: true });

const AT_ONCE = 5; // more use up an ordinary computer's memory
const WIDTH = 700;
const HEIGHT = 437;

const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" },
);
const failed = [];

async function photograph(slug, theme) {
  const { act, find, top = 0, settle = 900, width = WIDTH, from, left, around } = poses[slug] ?? {};
  const page = await browser.newPage({
    viewport: { width, height: 860 },
    deviceScaleFactor: 2,
    colorScheme: theme,
  });
  try {
    await page.goto(`${base}/${slug}`, { waitUntil: "load", timeout: 60_000 });
    // Only the demo: what is around it would show above and below a short one.
    await page.addStyleTag({
      content: `header, footer, nextjs-portal { display: none !important }
        ${around ? "" : "main > :not([data-pictured]) { visibility: hidden }"}`,
    });
    const demo = page.locator(find ?? "main > dl + *").first();
    await demo.evaluate((element) => element.setAttribute("data-pictured", ""));
    await demo.evaluate((element, most) => {
      const { top, height } = element.getBoundingClientRect();
      window.scrollBy({ top: top + Math.min(height, most) / 2 - window.innerHeight / 2, behavior: "instant" });
    }, HEIGHT);
    await page.waitForTimeout(settle);
    if (act) await act(page, demo);
    await page.waitForTimeout(700);
    const box = await demo.boundingBox();
    const y = from ?? box.y + (box.height < HEIGHT ? (box.height - HEIGHT) / 2 : 0) + top;
    const x = left ?? Math.max(0, Math.min(box.x + (box.width - WIDTH) / 2, width - WIDTH));
    const clip = { x, y: Math.max(0, Math.min(y, 860 - HEIGHT)), width: WIDTH, height: HEIGHT };
    const picture = await page.screenshot({ clip });
    await sharp(picture).resize(1120, 700).webp({ quality: 82 }).toFile(`${out}${slug}-${theme}.webp`);
  } catch (error) {
    failed.push(`${slug} (${theme})`);
    console.error(`${slug}: ${String(error).split("\n")[0]}`);
  } finally {
    await page.close();
  }
}

await Promise.all(
  Array.from({ length: AT_ONCE }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) await photograph(...next);
  }),
);
await browser.close();
console.log(`pictures: ${failed.length ? `failed for ${failed.join(", ")}` : "all taken"}`);
process.exitCode = failed.length ? 1 : 0;
