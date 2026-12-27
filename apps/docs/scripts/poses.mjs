// What is particular to a piece when its picture is taken. The rest is measured by build-pictures.mjs.
//   find     what to picture, instead of the demo that follows the page's header
//   also     more to picture once `act` is done, such as a list that opened
//   opened   pictures only this once `act` is done, for what opens over the page
//   flat     takes these at the size of their box, for pieces with more inside than is seen
//   at       the time it's to be, for pieces that show the time
//   still    stops the page's timers for the pictures, for pieces that change by themselves
//   bare     pictures what is in the demo without the panel it stands on
//   css      rules for the picture only: fewer rows, no captions, another arrangement
//   wide     how wide the page's column is, in px (620 if left out); less makes the piece look larger
//   closest  how few px the picture may span (480), for the smallest pieces
//   whole    pictures the whole window, this many px wide, for pieces that fill a screen
//   before   does something first, given the page and the demo
//   settle   then waits so many milliseconds (1800)
//   act      then does something, such as opening it
//   again    does it once more when the page has turned dark, for what takes its colours as it opens

const press = (name) => (page, demo) => demo.getByRole("button", { name }).first().click();
const wait = (count) => (page) => page.waitForTimeout(count);
const hide = (what) => `${what} { display: none !important }`;
const studio = "main > dl + section > div:first-child"; // a demo with its settings below: the demo

export const poses = {
  accordion: { wide: 520 },
  activity: { find: ".anwyn-activity" },
  anatomy: { find: `${studio} > div`, also: ".anwyn-an-svg", closest: 700 },
  approach: { whole: 1120, act: (page) => page.evaluate(() => window.scrollBy({ top: 560, behavior: "instant" })) },
  avatar: { still: true, settle: 9000, bare: true, wide: 540, css: hide("[data-pictured] > button") },
  backdrop: { find: ".anwyn-backdrop" },
  badge: { bare: true, wide: 640 },
  bento: { wide: 1000, settle: 6000, at: "2026-06-16T10:00:00Z" },
  board: { find: ".anwyn-board", wide: 860 },
  breadcrumbs: {
    bare: true,
    wide: 560,
    css: `${hide("[data-pictured] > .mt-4")} [data-pictured] .min-h-40 { min-height: 0 }`,
  },
  button: {
    css: `[data-pictured] { display: flex !important; flex-wrap: wrap; justify-content: center; gap: 1.75rem 1.5rem !important }
      [data-pictured] > li { min-height: 0; padding: 0; background: none; overflow: visible }
      [data-pictured] > li > p, [data-pictured] > li:has(img) { display: none !important }`,
  },
  chat: { find: ".anwyn-chat", also: ".anwyn-chat-composer", css: ".anwyn-chat { height: auto !important }" },
  choice: { wide: 448 },
  code: { find: ".anwyn-code", wide: 520 },
  "color-picker": { bare: true },
  combobox: {
    find: "main > dl + * > .anwyn-combobox:nth-child(2)",
    wide: 480,
    act: (page) => page.locator("[data-pictured]").getByRole("combobox").click(),
    also: ".anwyn-combobox-list",
  },
  "command-menu": {
    act: async (page, demo) => {
      await demo.getByRole("button").first().click();
      await page.waitForTimeout(700);
      await page.locator(".anwyn-command-list").evaluate((list) => {
        const { top, bottom } = list.getBoundingClientRect();
        const cut = [...list.querySelectorAll("[role=option]")].find(
          (row) => row.getBoundingClientRect().bottom > bottom,
        );
        if (cut) list.style.height = `${cut.getBoundingClientRect().top - top}px`;
      });
    },
    opened: ".anwyn-command",
  },
  compare: { still: true, settle: 4000 },
  confirm: { act: press("Delete"), opened: ".anwyn-confirm" },
  copy: { bare: true },
  counter: { bare: true, flat: ".anwyn-counter" },
  crop: { find: ".anwyn-crop" },
  "data-grid": { find: ".anwyn-grid", wide: 630 },
  "data-table": { find: ".anwyn-data-table", wide: 760 },
  develop: { find: ".anwyn-develop", settle: 9000 },
  dialog: { act: press("Stay here"), opened: ".anwyn-dialog" },
  dock: { css: hide("figcaption") },
  dust: { find: ".anwyn-dust", flat: ".anwyn-dust", settle: 3500 },
  edge: { still: true, settle: 2500 },
  editor: { find: ".anwyn-editor", wide: 560 },
  "event-calendar": { at: "2026-12-23T10:00:00Z", find: ".anwyn-cal", wide: 900 },
  filters: {
    bare: true,
    wide: 660,
    css: `${hide("[data-pictured] li:nth-child(n + 6), [data-pictured] > p")} [data-pictured] ul { min-height: 0 !important }`,
  },
  flow: { find: ".anwyn-flow", wide: 1000 },
  frames: { css: hide("[data-pictured] > div + div") },
  gallery: { find: ".anwyn-gallery", wide: 760 },
  globe: { still: true, at: "2026-06-16T10:00:00Z", css: hide(".anwyn-globe-list") },
  headline: { find: ".anwyn-headline" },
  "holo-card": { find: ".anwyn-hh", settle: 2500, wide: 1200 },
  letter: { find: ".anwyn-letter", settle: 5000 },
  links: { wide: 660, settle: 3000, css: hide("[data-pictured] > .mt-10") },
  "lit-text": { find: ".anwyn-lit", settle: 1500 },
  loader: { find: "h2:has-text('What it does') ~ div", bare: true, flat: ".anwyn-loader", settle: 1200 },
  markdown: { find: ".anwyn-chat", css: ".anwyn-chat { height: auto !important }" },
  menu: {
    act: press("Photo actions"),
    also: ".anwyn-menu",
    css: "[data-pictured] > img { aspect-ratio: 5 / 2 !important }",
  },
  navbar: {
    wide: 800,
    css: `${hide("[data-pictured] > .anwyn-tabs, [data-pictured] figure ~ p")} [data-pictured] > div:last-child { height: auto !important }`,
    act: async (page, demo) => {
      await demo.getByText("Rooms", { exact: true }).first().hover();
      await page.waitForTimeout(1800);
    },
  },
  notifications: { at: "2026-12-23T10:00:00Z", css: ".anwyn-notifications-window { max-height: 19rem !important }" },
  "page-transition": { find: "main > dl + div iframe" },
  pagination: { settle: 3000, bare: true, css: hide("[data-pictured] > p") },
  panels: { wide: 760 },
  pie: { css: "[data-pictured] { min-height: 0 !important }" },
  pond: { find: ".anwyn-pond", settle: 2500 },
  popover: { find: "main > dl + * div:has(> button)", act: press("Rates"), also: ".anwyn-popover" },
  progress: {
    still: true,
    bare: true,
    act: async (page, demo) => (await press("Start")(page, demo), await page.waitForTimeout(8000)),
  },
  questions: { find: ".anwyn-questions-card" },
  qr: { wide: 660 },
  "reading-line": {
    find: ".anwyn-rl",
    settle: 1500,
    act: async (page) => {
      await page.evaluate(() => window.scrollTo({ top: 1500, behavior: "instant" }));
    },
    css: ".anwyn-rl { left: 40% !important; right: auto !important }",
  },
  resizable: { css: hide("[data-pictured] > button") },
  // It sways, so its time is stopped; a moment more of it draws the dark petals.
  rose: { still: true, find: `${studio} canvas`, settle: 14000, again: (page) => page.clock.runFor(100) },
  scene: { still: true, find: ".anwyn-scene", settle: 5000 },
  "scroll-area": { still: true },
  select: {
    act: (page, demo) => demo.getByRole("combobox").or(demo.getByRole("button")).first().click(),
    again: async (page, demo) => {
      await page.keyboard.press("Escape");
      await page.waitForTimeout(600);
      await demo.getByRole("combobox").or(demo.getByRole("button")).first().click();
    },
    also: ".anwyn-select-list",
    css: hide("[data-pictured] p"),
  },
  selection: {
    css: hide("[data-pictured] > div:first-child"),
    act: async (page, demo) => {
      for (const tile of [0, 4]) await demo.locator(".anwyn-selection-tile").nth(tile).click();
      await page.mouse.move(5, 5);
    },
  },
  "sheet-import": { find: ".anwyn-sheet-import" },
  sidebar: { wide: 820 },
  sideways: {
    whole: 1120,
    before: (page) =>
      page.evaluate(() => document.querySelector(".anwyn-sideways").scrollIntoView({ behavior: "instant" })),
    css: ".anwyn-sideways-track > li:nth-child(n + 3) { visibility: hidden }",
  },
  signature: {
    act: async (page, demo) => {
      const pad = await demo.locator(".anwyn-signature-pad").boundingBox();
      const at = (x, y) => [pad.x + pad.width * x, pad.y + pad.height * y];
      await page.mouse.move(...at(0.2, 0.6));
      await page.mouse.down();
      for (let i = 0; i <= 60; i++) {
        const t = i / 60;
        await page.mouse.move(
          ...at(0.2 + t * 0.55 + 0.03 * Math.sin(t * 25), 0.5 + 0.22 * Math.cos(t * 25) * (1 - t * 0.7)),
        );
        await page.waitForTimeout(8);
      }
      await page.mouse.up();
    },
  },
  skeleton: { still: true, settle: 300, find: ".anwyn-skeleton" },
  sources: { find: ".anwyn-sources" },
  stack: { css: hide("[data-pictured] > li:nth-child(n + 3)") },
  stat: { css: hide("[data-pictured] > button") },
  sundial: { find: ".anwyn-sundial", at: "2026-10-16T08:20:00Z" },
  table: { css: hide("[data-pictured] tbody tr:nth-child(n + 8)") },
  terminal: { still: true, settle: 12000 },
  "theme-switch": { find: "main .anwyn-theme", closest: 380 },
  "time-picker": {
    bare: true,
    act: (page, demo) => demo.getByRole("button").first().click(),
    also: ".anwyn-time-pop",
    css: hide("[data-pictured] > .anwyn-time + *, [data-pictured] > figcaption"),
  },
  toast: {
    act: async (page, demo) => {
      await press("Save the album")(page, demo);
      await page.waitForTimeout(400);
      await press("Any news?")(page, demo);
      await page.waitForTimeout(600);
    },
    opened: ".anwyn-toaster",
    css: ".anwyn-toaster { inset: auto 30rem 30rem auto !important }",
  },
  tooltip: { act: (page, demo) => demo.getByRole("button").first().hover(), also: ".anwyn-tooltip", closest: 380 },
  tour: {
    act: async (page, demo) => (await press("Show me round")(page, demo), await page.waitForTimeout(1800)),
    css: ".anwyn-tour { --anwyn-tour-shade: transparent !important; --anwyn-tour-rim: var(--anwyn-tour-edge) !important }",
  },
  trace: { still: true, find: ".anwyn-chat", settle: 5000, act: wait(3000) },
  words: { still: true, settle: 2000 },
  empty: { find: ".anwyn-empty" },
  liquid: { wide: 800 },
  marquee: { flat: ".anwyn-marquee-view", still: true, wide: 1000 },
  peek: { wide: 560, css: hide("[data-pictured] li:nth-child(n + 7)") },
  timeline: {
    flat: ".anwyn-timeline-wheel",
    css: `${hide(".anwyn-timeline-group:nth-child(n + 2)")} [data-pictured] { overflow: clip !important }`,
    // The line ends with the last words, not in the room after them.
    act: (page, demo) =>
      demo.evaluate((line) => {
        const words = [...line.querySelectorAll("li *")].filter(
          (e) => !e.children.length && e.textContent && e.checkVisibility(),
        );
        const end = Math.max(...words.map((e) => e.getBoundingClientRect().bottom));
        line.style.height = `${end - line.getBoundingClientRect().top}px`;
      }),
  },
};
