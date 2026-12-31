import assert from "node:assert/strict";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import type { Browser, Page } from "playwright-core";
import { launch, mount, openHarness, watchErrors } from "./helpers";
import { startServer } from "./server";

describe("spreadsheet import in a real browser", () => {
  let browser: Browser;
  let server: Awaited<ReturnType<typeof startServer>>;
  before(async () => {
    server = await startServer();
    browser = await launch();
  });
  after(async () => {
    await browser.close();
    await server.close();
  });
  const open = async (width: number): Promise<Page> => {
    const page = await browser.newPage({ viewport: { width: Math.max(width, 400), height: 800 } });
    await openHarness(page, server.url);
    await mount(page, "sheet-import", {}, { width });
    return page;
  };

  for (const width of [900, 340])
    it(`takes a file Excel made, by keyboard, in ${String(width)}px`, async () => {
      const page = await open(width);
      const errors = watchErrors(page);
      await page.locator("input[type=file]").setInputFiles(join(import.meta.dirname, "guests.xlsx"));
      await page.getByRole("heading", { name: "Match the columns" }).waitFor();
      await page.getByRole("button", { name: "Check the rows" }).press("Enter");
      await page.getByText("2 of 3 rows need a look").waitFor();
      const box = await page.locator(".anwyn-sheet-import").evaluate((el) => el.scrollWidth - el.clientWidth);
      assert.ok(box <= 0, "it stays inside its place");
      await page.getByRole("textbox", { name: "Email, row 3" }).fill("jose@example.com");
      await page.keyboard.press("Enter");
      await page.getByRole("textbox", { name: "Name, row 4" }).fill("Kit");
      await page.keyboard.press("Tab");
      await page.getByRole("combobox", { name: "Room, row 4" }).selectOption("Loft");
      await page.getByText("All 3 rows are ready").waitFor();
      await page.getByRole("button", { name: "Import 3 rows" }).press("Enter");
      await page.getByRole("heading", { name: "3 rows imported" }).waitFor();
      assert.deepEqual(JSON.parse((await page.locator("output").textContent()) ?? ""), [
        {
          name: "Ada & Bo <Rowe>",
          email: "ada@example.com",
          arrives: "2026-12-26",
          nights: 3,
          room: "Loft",
          paid: true,
        },
        {
          name: "José Núñez",
          email: "jose@example.com",
          arrives: "2027-01-02",
          nights: 2.5,
          room: "Shore Room",
          paid: false,
        },
        { name: "Kit", email: "no-name@example.com", arrives: null, nights: null, room: "Loft", paid: null },
      ]);
      assert.deepEqual(errors(), []);
      await page.close();
    });

  it("reads ten thousand rows and takes a correction without a wait", async () => {
    const page = await open(900);
    const lines = Array.from(
      { length: 10_000 },
      (_, i) => `Guest ${String(i)},g${String(i)}@example.com,3/7/2026,2,Loft,yes`,
    );
    lines[5000] = "Guest,broken,3/7/2026,2,Loft,yes";
    const file = {
      name: "many.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(`Name,Email,Arrives,Nights,Room,Paid\n${lines.join("\n")}`),
    };
    await page.locator("input[type=file]").setInputFiles(file);
    await page.getByRole("button", { name: "Check the rows" }).click();
    const cell = page.getByRole("textbox", { name: "Email, row 5,002" });
    await cell.fill("right@example.com");
    const took = await cell.evaluate(
      (el) =>
        new Promise<number>((resolve) => {
          const start = performance.now();
          el.blur();
          requestAnimationFrame(() => setTimeout(() => resolve(performance.now() - start)));
        }),
    );
    await page.getByText("All 10,000 rows are ready").waitFor();
    assert.ok(took < 600, `${String(Math.round(took))} ms`);
    await page.close();
  });
});
