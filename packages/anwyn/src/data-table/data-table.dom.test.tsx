import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode, type ReactElement } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { assertClean, resetStubs } from "../../test/stubs";
import { DataTable, type DataTableColumn, type DataTablePart, type DataTableQuery, type DataTableView } from "./index";

interface Stay {
  id: string;
  guest: string;
  room: string;
  total: number;
}
const ROOMS = ["Loft", "Byre", "Garden"];
const stays: Stay[] = Array.from({ length: 30 }, (_, i) => ({
  id: `s${i + 1}`,
  guest: `Guest ${i + 1}`,
  room: ROOMS[i % 3],
  total: (i + 1) * 10,
}));
const columns: DataTableColumn<Stay>[] = [
  { id: "guest", header: "Guest", filter: "text" },
  { id: "room", header: "Room", filter: "choice" },
  { id: "total", header: "Total", align: "end", filter: "number" },
];
const keyOf = (row: Stay): string => row.id;
const shared = { caption: "Stays", columns, keyOf };
const keys = (): string[] =>
  Array.from(document.querySelectorAll<HTMLElement>("tr[data-key]"), (tr) => tr.dataset.key ?? "");
const press = (name: string | RegExp): void => void fireEvent.click(screen.getByRole("button", { name }));
const type = (el: HTMLElement, value: string): void => void fireEvent.change(el, { target: { value } });
const says = (): string => document.querySelector(".anwyn-data-table-foot [role=status]")?.textContent ?? "";

// It hides every popover, and can't show one.
HTMLElement.prototype.showPopover = function () {
  this.removeAttribute("popover");
};
HTMLElement.prototype.hidePopover = () => undefined;

describe("DataTable with rows", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("passes what's native to its root, and leaves nothing running", () => {
    let node: HTMLDivElement | null = null;
    const { unmount, container } = render(
      <StrictMode>
        <DataTable {...shared} rows={stays} id="mine" className="own" ref={(el) => void (node = el)} />
      </StrictMode>,
    );
    assert.equal(node, container.firstElementChild);
    assert.equal(container.querySelector("#mine")?.className, "anwyn-data-table own");
    unmount();
    assertClean();
  });

  it("searches, and offers a way back when nothing matches", async () => {
    render(<DataTable {...shared} rows={stays} search pageSize={10} />);
    assert.equal(says(), "1 to 10 of 30");
    press("Next page");
    assert.equal(keys()[0], "s11");
    type(screen.getByRole("searchbox", { name: "Search" }), "guest 7 LOFT");
    await waitFor(() => assert.deepEqual(keys(), ["s7"]));
    assert.equal(says(), "1 row");
    type(screen.getByRole("searchbox", { name: "Search" }), "nobody");
    await waitFor(() => assert.ok(screen.getByText("Nothing matches")));
    press("Clear all");
    await waitFor(() => assert.equal(keys().length, 10));
  });

  it("filters by what the rows hold, shows it, edits it and takes it away", async () => {
    const seen: DataTableView[] = [];
    render(<DataTable {...shared} rows={stays} onViewChange={(view) => seen.push(view)} />);
    press("Filter");
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Room" }));
    const box = screen.getByRole("checkbox", { name: /^Byre/ });
    assert.match(box.closest("label")?.textContent ?? "", /Byre10/);
    fireEvent.click(box);
    await waitFor(() => assert.equal(says(), "10 rows"));
    assert.deepEqual(seen.at(-1)?.filters, { room: { kind: "choice", values: ["Byre"] } });
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    assert.ok(document.activeElement === screen.getByRole("button", { name: "Filter" }));
    press("Remove Room: Byre");
    await waitFor(() => assert.equal(says(), "30 rows"));
    assert.deepEqual(seen.at(-1)?.filters, {});
  });

  it("orders by a header, up, down and back", async () => {
    render(<DataTable {...shared} rows={stays} />);
    const head = (): HTMLElement => screen.getByRole("columnheader", { name: /Total/ });
    press("Total");
    press("Total");
    await waitFor(() => assert.equal(keys()[0], "s30"));
    assert.equal(head().getAttribute("aria-sort"), "descending");
    press("Total");
    await waitFor(() => assert.equal(keys()[0], "s1"));
    assert.equal(head().getAttribute("aria-sort"), null);
  });

  it("keeps the heading of a column of buttons for screen readers only", () => {
    const remove = {
      id: "delete",
      header: "Delete",
      headerHidden: true,
      cell: () => <button type="button">Delete</button>,
    };
    render(<DataTable {...shared} columns={[...columns, remove]} rows={stays.slice(0, 1)} />);
    const head = screen.getByRole("columnheader", { name: /Delete/ });
    assert.equal(head.querySelector("span")?.style.position, "absolute");
    assert.equal(within(head).queryByRole("button"), null);
    const cells = document.querySelectorAll("tr[data-key] td");
    assert.equal(cells[1].getAttribute("data-label"), "Room");
    assert.equal(cells[3].hasAttribute("data-label"), false);
  });

  it("puts columns away, but not the one that names the row", () => {
    render(<DataTable {...shared} rows={stays} />);
    press("Columns");
    assert.equal(screen.queryByRole("checkbox", { name: "Guest" }), null);
    fireEvent.click(screen.getByRole("checkbox", { name: "Room" }));
    assert.equal(screen.queryByRole("columnheader", { name: /Room/ }), null);
  });

  it("chooses a run with Shift, every match with one box, and remembers across pages", async () => {
    let chosen: string[] = [];
    render(
      <DataTable
        {...shared}
        rows={stays}
        search
        pageSize={5}
        selectable
        onSelectedChange={(next) => (chosen = next)}
        actions={(all) => <b>{all.length} to do</b>}
      />,
    );
    const box = (name: string): HTMLInputElement => screen.getByRole("checkbox", { name });
    fireEvent.click(box("Select Guest 2"));
    fireEvent.click(box("Select Guest 4"), { shiftKey: true });
    assert.deepEqual(chosen, ["s2", "s3", "s4"]);
    assert.equal(box("Select all rows").indeterminate, true);
    press("Next page");
    assert.ok(screen.getByText("3 to do"));
    type(screen.getByRole("searchbox"), "loft");
    await waitFor(() => assert.equal(says(), "1 to 5 of 10"));
    fireEvent.click(box("Select all rows"));
    assert.equal(chosen.length, 12); // Guest 4 is in the Loft already
    fireEvent.click(box("Select all rows"));
    assert.deepEqual(chosen, ["s2", "s3"]);
  });

  it("goes to a typed page, never past the last, and survives rows going away", () => {
    const { rerender } = render(<DataTable {...shared} rows={stays} pageSize={10} />);
    const page = screen.getByRole<HTMLInputElement>("textbox", { name: /Page/ });
    fireEvent.focus(page);
    type(page, "99");
    fireEvent.keyDown(page, { key: "Enter" });
    assert.equal(says(), "21 to 30 of 30");
    press("Next page");
    assert.equal(says(), "21 to 30 of 30");
    rerender(<DataTable {...shared} rows={stays.slice(0, 12)} pageSize={10} />);
    assert.equal(says(), "11 to 12 of 12");
    rerender(<DataTable {...shared} rows={[]} pageSize={10} />);
    assert.ok(screen.getByText("Nothing here yet"));
  });
});

describe("DataTable with load", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);
  const server = (query: DataTableQuery): DataTablePart<Stay> => {
    const found = stays.filter(({ guest }) => guest.toLowerCase().includes(query.search.toLowerCase()));
    return { rows: found.slice(query.offset, query.offset + query.limit), total: found.length };
  };

  it("asks for a page at a time, and once for what has been typed", async () => {
    const asked: DataTableQuery[] = [];
    const load = (query: DataTableQuery): Promise<DataTablePart<Stay>> => {
      asked.push(query);
      return Promise.resolve(server(query));
    };
    render(<DataTable {...shared} load={load} search pageSize={10} />);
    await waitFor(() => assert.equal(says(), "1 to 10 of 30"));
    press("Next page");
    await waitFor(() => assert.equal(keys()[0], "s11"));
    assert.deepEqual([asked.length, asked[1].offset, asked[1].limit], [2, 10, 10]);
    // Back to one that's already here.
    press("Previous page");
    assert.equal(keys()[0], "s1");
    for (const text of ["g", "gu", "guest 3"]) type(screen.getByRole("searchbox"), text);
    await waitFor(() => assert.deepEqual(keys(), ["s3", "s30"]));
    assert.equal(asked.length, 3);
    assert.equal(asked[2].search, "guest 3");
  });

  it("ignores an answer that comes too late", async () => {
    const waiting = new Map<string, { answer: () => void; signal: AbortSignal }>();
    const load = (query: DataTableQuery, signal: AbortSignal): Promise<DataTablePart<Stay>> =>
      new Promise((resolve) => {
        waiting.set(query.sort?.direction ?? "none", { signal, answer: () => resolve(server(query)) });
      });
    render(<DataTable {...shared} load={load} pageSize={5} first={{ rows: stays.slice(0, 5), total: 30 }} />);
    assert.equal(waiting.size, 0);
    press("Total");
    press("Total");
    assert.equal(waiting.get("asc")?.signal.aborted, true);
    assert.equal(document.querySelector("table")?.getAttribute("aria-busy"), "true");
    // The old rows stay while the new ones come.
    assert.equal(keys().length, 5);
    await act(async () => {
      waiting.get("asc")?.answer();
      await Promise.resolve();
    });
    assert.equal(document.querySelector("table")?.getAttribute("aria-busy"), "true");
    await act(async () => {
      waiting.get("desc")?.answer();
      await Promise.resolve();
    });
    await waitFor(() => assert.equal(document.querySelector("table")?.getAttribute("aria-busy"), null));
  });

  it("says when rows didn't load, and tries again", async () => {
    let isDown = true;
    const load = (query: DataTableQuery): Promise<DataTablePart<Stay>> =>
      isDown ? Promise.reject(new Error("down")) : Promise.resolve(server(query));
    const table = (version: number): ReactElement => (
      <DataTable {...shared} load={load} pageSize={10} version={version} />
    );
    const { rerender, unmount } = render(<StrictMode>{table(1)}</StrictMode>);
    await waitFor(() => assert.match(screen.getByRole("alert").textContent, /Some rows didn't load/));
    isDown = false;
    press("Try again");
    await waitFor(() => assert.equal(keys().length, 10));
    assert.equal(screen.queryByRole("alert"), null);
    isDown = true;
    rerender(<StrictMode>{table(2)}</StrictMode>);
    await waitFor(() => assert.ok(screen.getByRole("alert")));
    unmount();
    assertClean();
  });
});
