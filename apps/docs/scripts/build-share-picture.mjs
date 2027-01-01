// Takes the picture that links to the site are shared with: the landing page's hero, without its small print.
// Run the site first, then: node scripts/build-share-picture.mjs [http://localhost:3000]
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const site = process.argv[2] ?? "http://localhost:3000";
const picture = fileURLToPath(new URL("../app/opengraph-image.jpg", import.meta.url));

const browser = await chromium.launch({ channel: "chrome" });
// 1200 by 630 is what sites ask for. This is that shape, wide enough for the whole heap, and twice as sharp.
const page = await browser.newPage({ viewport: { width: 1440, height: 756 }, deviceScaleFactor: 5 / 3 });
await page.route(`${site}/`, async (route) => {
  const response = await route.fetch();
  const css = `
    header, nextjs-portal { display: none !important; }
    div:has(> .isolate > h1) { padding: 0 !important; position: fixed; inset: 0; z-index: 9; }
    .isolate:has(> h1) { border-radius: 0 !important; height: 100vh; }
    .isolate:has(> h1) .max-w-sm { padding-bottom: 2.25rem !important; }
    .isolate:has(> h1) .max-w-sm > * { display: none; }
    .isolate:has(> h1) .max-w-sm::before { content: "Anwyn"; font-size: 5.5rem; line-height: 1; font-weight: 600; letter-spacing: -0.06em; }
  `;
  const body = (await response.text()).replace("</head>", `<style>${css}</style></head>`);
  await route.fulfill({ response, body });
});
await page.goto(`${site}/`);
await page.evaluate(() => document.fonts.ready);
// The pieces take a few seconds to fall and come to rest.
await page.waitForTimeout(14_000);
await page.screenshot({ path: picture, type: "jpeg", quality: 88 });
await browser.close();
console.log(picture);
