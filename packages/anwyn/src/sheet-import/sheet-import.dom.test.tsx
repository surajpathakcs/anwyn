import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { resetStubs } from "../../test/stubs";
import { SheetImport } from "./sheet-import";
import type { SheetColumn, SheetImportProps, SheetRow } from "./types";

afterEach(() => {
  cleanup();
  resetStubs();
});

const columns: SheetColumn[] = [
  { id: "name", name: "Name", required: true },
  { id: "email", name: "Email", kind: "email", required: true, unique: true },
  { id: "nights", name: "Nights", kind: "number" },
];
const csv = "Guest list,,\n\nName,E-mail,Nights,Notes\nAda,ada@x.example,3,\nBo,bo@,2,late\nCy,cy@x.example,two,\n";

const show = (onImport: SheetImportProps["onImport"], more: Partial<SheetImportProps> = {}) =>
  render(<SheetImport label="Import guests" columns={columns} onImport={onImport} {...more} />);
const give = (text: string): void => {
  const input = screen.getByLabelText(/Choose a file/, { selector: "input" });
  const file = new File([text], "guests.csv");
  Object.defineProperty(input, "files", { configurable: true, value: { 0: file, length: 1, item: () => file } });
  fireEvent.change(input);
};
const type = (name: string, text: string): void => {
  const cell = screen.getByRole("textbox", { name });
  fireEvent.change(cell, { target: { value: text } });
  fireEvent.blur(cell);
};

describe("SheetImport", () => {
  it("goes from a messy file to clean rows", async () => {
    const got: SheetRow[][] = [];
    show((rows) => {
      got.push(rows);
      return Promise.resolve();
    });
    give(csv);
    await screen.findByRole("heading", { name: "Match the columns" });
    // The title above the table is no heading, and the hyphen makes no difference.
    assert.equal(screen.getByRole<HTMLSelectElement>("combobox", { name: /Email/ }).selectedOptions[0].text, "E-mail");
    assert.ok(screen.getByText("Not used: Notes"));
    fireEvent.click(screen.getByRole("button", { name: "Check the rows" }));
    assert.match(screen.getByRole("status").textContent, /2 of 3 rows need a look/);
    // The rows have the numbers they have in the file.
    assert.equal(screen.getByRole("textbox", { name: "Email, row 5" }).getAttribute("aria-invalid"), "true");
    type("Email, row 5", "bo@x.example");
    type("Nights, row 6", "2");
    // Corrected rows stay in their place.
    assert.ok(screen.getByRole("textbox", { name: "Email, row 5" }));
    assert.match(screen.getByRole("status").textContent, /All 3 rows are ready/);
    fireEvent.click(screen.getByRole("button", { name: "Import 3 rows" }));
    await screen.findByRole("heading", { name: "3 rows imported" });
    assert.deepEqual(got, [
      [
        { name: "Ada", email: "ada@x.example", nights: 3 },
        { name: "Bo", email: "bo@x.example", nights: 2 },
        { name: "Cy", email: "cy@x.example", nights: 2 },
      ],
    ]);
  });

  it("keeps what the server refuses, says why, and sends only that again", async () => {
    const got: number[] = [];
    show((rows) => {
      got.push(rows.length);
      return Promise.resolve(got.length === 1 ? { 1: { email: "Already a guest" } } : undefined);
    });
    give("Name,Email\nAda,ada@x.example\nBo,bo@x.example\n");
    fireEvent.click(await screen.findByRole("button", { name: "Check the rows" }));
    fireEvent.click(screen.getByRole("button", { name: "Import 2 rows" }));
    await screen.findByText("Already a guest");
    assert.match(screen.getByRole("status").textContent, /1 row imported. 1 of 1 rows need a look/);
    type("Email, row 3", "bo2@x.example");
    fireEvent.click(screen.getByRole("button", { name: "Import 1 row" }));
    await screen.findByRole("heading", { name: "2 rows imported" });
    assert.deepEqual(got, [2, 1]);
  });

  it("loses nothing when it fails", async () => {
    let tries = 0;
    show(() => (++tries === 1 ? Promise.reject(new Error("down")) : Promise.resolve()));
    give("Name,Email\n,ada@x.example\n");
    fireEvent.click(await screen.findByRole("button", { name: "Check the rows" }));
    type("Name, row 2", "Ada");
    fireEvent.click(screen.getByRole("button", { name: "Import 1 row" }));
    await waitFor(() => assert.match(screen.getByRole("alert").textContent, /didn't go through/));
    assert.equal(screen.getByRole<HTMLInputElement>("textbox", { name: "Name, row 2" }).value, "Ada");
    fireEvent.click(screen.getByRole("button", { name: "Import 1 row" }));
    await screen.findByRole("heading", { name: "1 row imported" });
  });

  it("won't go on without a column it needs", async () => {
    show(() => Promise.resolve());
    give("Name,Nights\nAda,3\n");
    // The step takes the focus to its title first, which would take it from the column again.
    const title = await screen.findByRole("heading", { name: "Match the columns" });
    await waitFor(() => assert.ok(document.activeElement === title));
    fireEvent.click(screen.getByRole("button", { name: "Check the rows" }));
    const missing = screen.getByRole("combobox", { name: /Email/ });
    // Not assert.equal: when it fails, it writes out both elements, and that takes forever.
    assert.ok(document.activeElement === missing, "the column it needs has the focus");
    assert.equal(missing.getAttribute("aria-invalid"), "true");
  });

  it("says why a file won't do, and takes pasted cells", async () => {
    show(() => Promise.resolve(), { maxRows: 2 });
    give("");
    await waitFor(() => assert.match(screen.getByRole("alert").textContent, /no rows/));
    give("Name,Email\n" + "a,a@x.example\n".repeat(4));
    await waitFor(() => assert.match(screen.getByRole("alert").textContent, /The most is 2/));
    give("PK not really a workbook");
    await waitFor(() => assert.match(screen.getByRole("alert").textContent, /can't be read/));
    fireEvent.paste(screen.getByLabelText(/Choose a file/, { selector: "input" }), {
      clipboardData: { files: { item: () => null }, getData: () => "Ada\tada@x.example\nBo\tbo@x.example" },
    });
    await screen.findByRole("heading", { name: "Match the columns" });
    assert.equal(screen.getByRole<HTMLInputElement>("checkbox").checked, false);
  });

  it("leaves a row out, and tells the import to stop when it goes away", async () => {
    let signal: AbortSignal | undefined;
    const view = show((_, tools) => {
      signal = tools.signal;
      return new Promise(() => undefined);
    });
    give("Name,Email\nAda,ada@x.example\nBo,\n");
    fireEvent.click(await screen.findByRole("button", { name: "Check the rows" }));
    fireEvent.click(screen.getByRole("button", { name: "Leave out row 3" }));
    fireEvent.click(screen.getByRole("button", { name: "Import 1 row" }));
    assert.equal(signal?.aborted, false);
    view.unmount();
    assert.equal((signal as AbortSignal | undefined)?.aborted, true);
  });
});
