import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode, createRef } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { assertClean, resetStubs } from "../../test/stubs";
import { Filters, type Filter, type FilterField } from "./index";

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
