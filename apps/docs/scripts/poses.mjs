// What to do to a demo before its picture is taken, for pieces that show nothing until they're used.
//   act     does it, given the page and the demo
//   find    pictures this instead of what follows the page's header
//   top     moves the frame down by so many pixels
//   from    takes the window from this height down, wherever the demo is
//   left    takes the window from this far across, instead of around the demo's middle
//   around  leaves what is around the demo in the picture
//   settle  waits so many milliseconds first (900 if left out)
//   width   the window's width, for pieces that need room

const press = (name) => (page, demo) => demo.getByRole("button", { name }).first().click();
const seconds = (count) => (page) => page.waitForTimeout(count * 1000);

export const poses = {
  approach: { act: (page) => page.evaluate(() => window.scrollBy({ top: 620, behavior: "instant" })), from: 210 },
  chat: { top: 90 },
  combobox: { act: (page, demo) => demo.getByRole("combobox").nth(1).click(), top: 60 },
  "command-menu": {
    act: async (page, demo) => {
      await demo.getByRole("button").first().click();
      await page.waitForTimeout(500);
    },
    from: 60,
  },
  confirm: { act: press("Delete") },
  develop: { settle: 6000 },
  dialog: { act: press("Your trip"), top: 60 },
  dust: { settle: 3500 },
  "holo-card": { find: ".anwyn-hh", settle: 2500, width: 1200 },
  letter: { find: ".anwyn-letter", settle: 5000 },
  links: { settle: 3000 },
  "lit-text": { find: ".anwyn-lit", settle: 1500 },
  loader: { find: "h2:has-text('What it does') ~ div", settle: 1200 },
  menu: { act: press("Photo actions"), top: 190 },
  popover: { act: press("Rates"), top: -110 },
  progress: { act: async (page, demo) => (await press("Start")(page, demo), await page.waitForTimeout(3200)) },
  rose: { settle: 6000 },
  scene: { settle: 5000 },
  select: { act: (page, demo) => demo.getByRole("combobox").or(demo.getByRole("button")).first().click() },
  sidebar: { width: 1000, left: 0 },
  signature: {
    act: async (page, demo) => {
      const pad = await demo.locator("canvas, svg").first().boundingBox();
      if (!pad) return;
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
  terminal: { settle: 6000 },
  "time-picker": { act: (page, demo) => demo.getByRole("button").first().click(), top: 60 },
  toast: { act: press("Save the album"), top: 60 },
  tooltip: { act: (page, demo) => demo.getByRole("button").first().hover() },
  tour: { act: async (page, demo) => (await press("Show me round")(page, demo), await page.waitForTimeout(900)) },
  trace: { act: seconds(3), settle: 5000 },
  "reading-line": { find: "article > h2 ~ h2", around: true, width: 1200, left: 0, from: 200, settle: 1500 },
};
