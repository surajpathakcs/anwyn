import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs } from "../../test/stubs";
import { Table } from "./index";

const rows = ["Cara", "Ailsa", "Bram", "Dina"].map((guest, i) => ({ guest, nights: 4 - i }));
const columns = [
  { id: "guest", header: "Guest", sortable: true },
  { id: "nights", header: "Nights", sortable: true },
];
const keyOf = (row: (typeof rows)[number]): string => row.guest;
const names = (): string[] =>
  Array.from(document.querySelectorAll<HTMLElement>("tbody tr"), (tr) => tr.dataset.key ?? "");
const box = (name: string): HTMLInputElement => screen.getByRole("checkbox", { name });

describe("Table", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("sorts up, down, then back, and says so", () => {
    render(
      <StrictMode>
        <Table caption="Bookings" columns={columns} rows={rows} keyOf={keyOf} />
      </StrictMode>,
    );
    const press = (): void => void fireEvent.click(screen.getByRole("button", { name: "Guest" }));
    press();
    assert.deepEqual(names(), ["Ailsa", "Bram", "Cara", "Dina"]);
    assert.equal(screen.getByRole("columnheader", { name: /^Guest/ }).getAttribute("aria-sort"), "ascending");
    press();
    assert.deepEqual(names(), ["Dina", "Cara", "Bram", "Ailsa"]);
    press();
    assert.deepEqual(names(), ["Cara", "Ailsa", "Bram", "Dina"]);
  });

  it("chooses ranges with Shift, and all with a mixed state", () => {
    const seen: string[][] = [];
    render(
      <Table
        caption="B"
        columns={columns}
        rows={rows}
        keyOf={keyOf}
        selectable
        onSelectedChange={(k) => seen.push(k)}
      />,
    );
    fireEvent.click(box("Select Ailsa"));
    assert.equal(box("Select all rows").indeterminate, true);
    fireEvent.click(box("Select Dina"), { shiftKey: true });
    assert.deepEqual(seen.at(-1), ["Ailsa", "Bram", "Dina"]);
    fireEvent.click(box("Select all rows"));
    assert.equal(seen.at(-1)?.length, 4);
    fireEvent.click(box("Select all rows"));
    assert.deepEqual(seen.at(-1), []);
  });

  it("presses rows, shows what is empty, and cleans up", () => {
    const pressed: string[] = [];
    const view = render(
      <Table caption="B" columns={columns} rows={rows} keyOf={keyOf} onRowPress={(r) => pressed.push(r.guest)} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Cara" }));
    fireEvent.click(screen.getByText("3"));
    assert.deepEqual(pressed, ["Cara", "Ailsa"]);
    view.rerender(<Table caption="B" columns={columns} rows={[]} keyOf={keyOf} empty="No bookings" />);
    assert.ok(screen.getByText("No bookings"));
    view.unmount();
    assertClean();
  });
});
