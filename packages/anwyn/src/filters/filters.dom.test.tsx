import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode, createRef, useState } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { assertClean, resetStubs } from "../../test/stubs";
import { Filters, fromSearchParams, toSearchParams, type Filter, type FilterField } from "./index";

const fields: FilterField[] = [
  { id: "room", label: "Room", kind: "choice", options: [{ value: "loft", label: "Loft" }] },
  { id: "guest", label: "Guest", kind: "text" },
];
const both: Filter[] = [
  { id: "a", field: "room", is: "is", value: ["loft"] },
  { id: "b", field: "guest", is: "has", value: "mor" },
];
const isFocused = (el: HTMLElement): void => assert.ok(document.activeElement === el);

describe("Filters", () => {
  beforeEach(() => {
    resetStubs();
    HTMLElement.prototype.showPopover = function (this: HTMLElement) {
      this.removeAttribute("popover");
    };
    HTMLElement.prototype.hidePopover = () => undefined;
  });
  afterEach(async () => {
    cleanup();
    await new Promise((done) => setTimeout(done, 20));
    assertClean();
  });

  it("gives the root its props, and has a toolbar with one stop for Tab", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Filters ref={ref} fields={fields} defaultValue={both} className="mine" style={{ color: "red" }} data-x="1" />,
    );
    assert.equal(ref.current?.className, "anwyn-filters mine");
    assert.equal(ref.current.dataset.x, "1");
    const row = screen.getByRole("toolbar", { name: "Filters" });
    assert.equal(row.querySelectorAll('[tabindex="0"]').length, 1);
    screen.getByRole("group", { name: "Room is Loft" });
    screen.getByRole("button", { name: "Remove Guest contains mor" });
  });

  it("adds by typing in StrictMode, and never tells of a half written one", async () => {
    const heard: Filter[][] = [];
    render(
      <StrictMode>
        <Filters fields={fields} onValueChange={(next) => heard.push(next)} />
      </StrictMode>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Add filter" }));
    const line = screen.getByRole("combobox");
    isFocused(line);
    fireEvent.keyDown(line, { key: "ArrowDown" });
    fireEvent.keyDown(line, { key: "Enter" });
    assert.equal(heard.length, 0);
    fireEvent.change(line, { target: { value: "mor" } });
    fireEvent.keyDown(line, { key: "Enter" });
    assert.deepEqual(heard, [[{ id: "guest-1", field: "guest", is: "has", value: "mor" }]]);
    isFocused(screen.getByRole("button", { name: "Add filter" }));
    await waitFor(() => assert.ok(screen.queryByRole("combobox") === null));
  });

  it("shows a filter of no known field, which can only be removed, and doesn't trip over odd values", () => {
    const odd: Filter[] = [
      { id: "a", field: "gone", is: "is", value: ["x"] },
      { id: "b", field: "room", is: "is", value: "attic" },
      { id: "c", field: "guest", is: "between", value: null },
    ];
    render(<Filters fields={fields} defaultValue={odd} />);
    assert.equal(screen.getByRole("group", { name: "gone is x" }).querySelectorAll("button").length, 1);
    fireEvent.click(screen.getByRole("button", { name: "Remove gone is x" }));
    assert.ok(screen.queryByRole("group", { name: "gone is x" }) === null);
    screen.getByRole("group", { name: "Room is attic" });
  });

  const press = (name: string): boolean => fireEvent.click(screen.getByRole("button", { name }));
  const names = (): (string | null)[] => screen.queryAllByRole("group").map((el) => el.getAttribute("aria-label"));

  it("says what went, and brings it back, when the address gives new ids", () => {
    const App = () => {
      const [query, setQuery] = useState("guest=has.a&guest=has.b&guest=has.c");
      const value = fromSearchParams(new URLSearchParams(query), fields);
      return <Filters fields={fields} value={value} onValueChange={(next) => setQuery(`${toSearchParams(next)}`)} />;
    };
    const { container } = render(<App />);
    press("Remove Guest contains a");
    assert.deepEqual(names(), ["Guest contains b", "Guest contains c"]);
    assert.equal(container.querySelector("[aria-live]")?.textContent, "Guest contains a, removed");
    fireEvent.keyDown(screen.getByRole("button", { name: "Remove Guest contains b" }), { key: "z", ctrlKey: true });
    assert.deepEqual(names(), ["Guest contains a", "Guest contains b", "Guest contains c"]);
  });

  it("leaves a refused change out of the next, and adds up quick ones for a late app", () => {
    const three = ["a", "b", "c"].map((text): Filter => ({ id: text, field: "guest", is: "has", value: text }));
    const App = () => {
      const [value, setValue] = useState(three);
      // "b" can't be removed.
      const change = (next: Filter[]): void => {
        if (next.some(({ id }) => id === "b")) setValue(next);
      };
      return <Filters fields={fields} value={value} onValueChange={change} />;
    };
    render(<App />);
    press("Remove Guest contains a");
    press("Remove Guest contains b");
    press("Remove Guest contains c");
    assert.deepEqual(names(), ["Guest contains b"]);
    cleanup();

    const heard: Filter[][] = [];
    const page = (value: Filter[]) => (
      <Filters fields={fields} value={value} onValueChange={(next) => heard.push(next)} />
    );
    const { rerender } = render(page(three));
    press("Remove Guest contains a");
    press("Remove Guest contains b");
    assert.deepEqual(heard.at(-1), [three[2]]);
    rerender(page(heard[0]));
    rerender(page(heard[1]));
    assert.deepEqual(names(), ["Guest contains c"]);
  });

  it("draws the rows in view of a long list, and always the active one", () => {
    const options = Array.from({ length: 2000 }, (_, i) => ({ value: `v${i}`, label: `Option ${i}` }));
    render(<Filters fields={[{ id: "many", label: "Many", kind: "choice", options }, fields[1]]} />);
    press("Add filter");
    fireEvent.click(screen.getByRole("option", { name: "Many" }));
    assert.ok(screen.getAllByRole("option").length < 80);
    const line = screen.getByRole("combobox");
    fireEvent.keyDown(line, { key: "ArrowUp" });
    const active = document.getElementById(line.getAttribute("aria-activedescendant") ?? "");
    assert.equal(active?.textContent, "Option 1999");
    assert.equal(active.getAttribute("aria-posinset"), "2000");
  });

  it("doesn't open for no fields, and goes straight to an only one", () => {
    const { rerender } = render(<Filters fields={[]} />);
    press("Add filter");
    assert.ok(screen.queryByRole("dialog") === null);
    rerender(<Filters fields={fields.slice(0, 1)} />);
    press("Add filter");
    screen.getByRole("option", { name: "Loft" });
    assert.ok(screen.queryByRole("button", { name: "Back" }) === null);
    fireEvent.click(screen.getByRole("option", { name: "Loft" }));
    assert.deepEqual(names(), ["Room is Loft"]);
  });

  it("stays open when Escape only drops a word that's being composed", () => {
    render(<Filters fields={fields} />);
    press("Add filter");
    fireEvent.keyDown(screen.getByRole("combobox"), { key: "Escape", isComposing: true });
    assert.equal(screen.getByRole("button", { name: "Add filter" }).getAttribute("aria-expanded"), "true");
  });

  it("lives through an answer that isn't options", async () => {
    const odd = [{ value: "x" }, null, { value: "a", label: "Oban" }] as unknown as { value: string; label: string }[];
    render(<Filters fields={[{ id: "town", label: "Town", kind: "choice", options: () => Promise.resolve(odd) }]} />);
    press("Add filter");
    await screen.findByRole("option", { name: "Oban" });
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "o" } });
    assert.equal(screen.getAllByRole("option").length, 1);
  });

  it("keeps what's typed in the search box while a slow app catches up, and gives way to the app", () => {
    const search = (text: string): Filter[] => (text ? [{ id: "search", field: "", is: "has", value: text }] : []);
    const page = (text: string) => (
      <Filters search fields={fields} value={search(text)} onValueChange={() => undefined} />
    );
    const { rerender } = render(page(""));
    const box = screen.getByRole<HTMLInputElement>("textbox", { name: "Search" });
    box.focus();
    fireEvent.change(box, { target: { value: "l" } });
    fireEvent.change(box, { target: { value: "lo" } });
    rerender(page("l"));
    assert.equal(box.value, "lo");
    rerender(page("lo"));
    rerender(page("other"));
    assert.equal(box.value, "other");
  });
});
