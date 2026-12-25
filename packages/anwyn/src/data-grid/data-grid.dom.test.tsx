import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode, useEffect, useState } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs, setMedia } from "../../test/stubs";
import { DataGrid, type DataGridProps, type GridChange, type GridColumn, type GridValue } from "./index";

interface Room {
  id: string;
  name: string;
  may: GridValue;
  june: GridValue;
  open: boolean;
  view: string;
}
const start: Room[] = [
  { id: "loft", name: "Loft", may: 100, june: 110, open: true, view: "sea" },
  { id: "garden", name: "Garden", may: 80, june: 90, open: false, view: "hill" },
  { id: "bothy", name: "Bothy", may: 60, june: 70, open: true, view: "sea" },
];
const columns: GridColumn<Room>[] = [
  { id: "name", header: "Room" },
  { id: "may", header: "May", kind: "number", check: (to) => (Number(to) < 0 ? "Below nothing" : undefined) },
  { id: "june", header: "June", kind: "number" },
  { id: "mean", header: "Mean", kind: "number", value: (r) => (Number(r.may) + Number(r.june)) / 2, editable: false },
  { id: "open", header: "Open", kind: "check" },
  {
    ...{ id: "view", header: "View", kind: "choice" },
    options: [
      { value: "sea", label: "The sea" },
      { value: "hill", label: "The hill" },
    ],
  },
];

interface Answer {
  ok: () => Promise<void>;
  no: (why: string) => Promise<void>;
}
interface HouseProps extends Partial<DataGridProps<Room>> {
  acts?: (readonly GridChange[])[];
  /** Each save waits for its answer here. */
  answers?: Answer[];
}
/** Changes the rows from outside. */
const outside = new window.EventTarget();
const setRooms = (next: (now: Room[]) => Room[]): void =>
  act(() => void outside.dispatchEvent(new window.CustomEvent("rooms", { detail: next })));

function House({ acts, answers, ...props }: HouseProps) {
  const [rooms, set] = useState(start);
  useEffect(() => {
    const change = (event: Event): void => set((event as CustomEvent<(now: Room[]) => Room[]>).detail);
    outside.addEventListener("rooms", change);
    return () => outside.removeEventListener("rooms", change);
  }, []);
  const apply = (changes: readonly GridChange[]): void =>
    set((now) =>
      now.map((room) => changes.reduce((r, { key, column, to }) => (key === r.id ? { ...r, [column]: to } : r), room)),
    );
  return (
    <DataGrid
      label="Rates"
      locale="en-GB"
      columns={columns}
      rows={rooms}
      keyOf={(room) => room.id}
      onChange={(changes) => {
        acts?.push(changes);
        if (!answers) {
          apply(changes);
          return undefined;
        }
        return new Promise<void>((yes, no) => {
          answers.push({
            ok: () =>
              act(async () => {
                apply(changes);
                yes();
                await Promise.resolve();
              }),
            no: (why) =>
              act(async () => {
                no(new Error(why));
                await Promise.resolve();
              }),
          });
        });
      }}
      {...props}
    />
  );
}

const grid = (): HTMLElement => screen.getByRole("grid");
const focused = (): HTMLTextAreaElement => document.activeElement as HTMLTextAreaElement;
const cell = (row: number, col: number): HTMLElement => {
  const found = grid().querySelector<HTMLElement>(`[data-row="${row}"] > [data-col="${col}"]`);
  assert.ok(found, `no cell ${row},${col}`);
  return found;
};
const shows = (row: number, col: number): string | null =>
  cell(row, col).querySelector(".anwyn-grid-text")?.textContent ?? null;
/** Where the keys are, as "row,col", whatever holds them. */
const at = (): string => {
  const own = focused().closest<HTMLElement>("[data-col]");
  return own
    ? `${own.parentElement?.dataset.row},${own.dataset.col}`
    : (focused().getAttribute("role") ?? focused().tagName);
};
const key = (pressed: string, more: object = {}): boolean => fireEvent.keyDown(focused(), { key: pressed, ...more });
const type = (text: string): boolean => fireEvent.change(focused(), { target: { value: text } });
const press = (row: number, col: number, more: object = {}): void => {
  fireEvent.pointerDown(cell(row, col), { button: 0, pointerType: "mouse", pointerId: 1, ...more });
  fireEvent.pointerUp(window, { pointerType: "mouse", pointerId: 1 });
};
const paste = (text: string): boolean => fireEvent.paste(focused(), { clipboardData: { getData: () => text } });
const heard = (): string => screen.getByRole("status").textContent;
const selected = (): number => grid().querySelectorAll('[data-col][aria-selected="true"]').length;
const plain = (acts: (readonly GridChange[])[]): string[] =>
  acts.map((changes) => changes.map((c) => `${c.key}.${c.column} ${String(c.from)}>${String(c.to)}`).join(" "));

describe("DataGrid", () => {
  beforeEach(() => {
    resetStubs();
    setMedia("(prefers-reduced-motion: reduce)", true);
  });
  afterEach(cleanup);

  it("is a named grid with one tab stop, and gives its root what it's given", () => {
    const root = createRef<HTMLDivElement>();
    render(<House id="rates" className="mine" ref={root} />);
    assert.ok(root.current?.id === "rates" && root.current.className.includes("mine"));
    assert.ok(screen.getByRole("grid", { name: "Rates" }));
    assert.equal(grid().getAttribute("aria-rowcount"), "4");
    assert.equal(grid().querySelectorAll('textarea, input, [tabindex="0"]').length, 1);
    assert.equal(cell(0, 3).getAttribute("aria-readonly"), "true");
  });

  it("goes about by the keys, and stretches with Shift", () => {
    render(<House />);
    press(0, 1);
    assert.equal(at(), "0,1");
    key("ArrowDown");
    key("ArrowRight");
    assert.equal(at(), "1,2");
    key("ArrowUp", { shiftKey: true });
    key("ArrowLeft", { shiftKey: true });
    assert.deepEqual([at(), selected(), heard()], ["1,2", 4, "2 rows, 2 columns"]);
    key("End", { ctrlKey: true });
    assert.equal(at(), "2,5");
    key("a", { ctrlKey: true });
    assert.equal(selected(), 18);
  });

  it("lets Tab go by until it's in use, and again after Escape", () => {
    render(<House />);
    act(() => screen.getByRole("textbox").focus());
    assert.equal(key("Tab"), true); // not prevented: on to what's next on the page
    key("ArrowDown");
    assert.equal(key("Tab"), false);
    assert.equal(at(), "1,1");
    key("Escape");
    assert.equal(key("Tab"), true);
  });

  it("types over a cell, takes it on Enter and goes down, and back to where the Tabs began", () => {
    const acts: (readonly GridChange[])[] = [];
    render(
      <StrictMode>
        <House acts={acts} />
      </StrictMode>,
    );
    press(0, 1);
    type("105");
    assert.equal(acts.length, 0);
    key("Tab");
    assert.equal(at(), "0,2");
    type("115");
    key("Enter");
    assert.equal(at(), "1,1");
    assert.deepEqual(plain(acts), ["loft.may 100>105", "loft.june 110>115"]);
    assert.deepEqual([shows(0, 1), shows(0, 3)], ["105", "110"]);
    type("9");
    key("Escape");
    assert.deepEqual([shows(1, 1), acts.length, at()], ["80", 2, "1,1"]);
  });

  it("doesn't take a word still being composed", () => {
    render(<House />);
    press(0, 0);
    fireEvent.compositionStart(focused());
    type("\u308d");
    fireEvent.keyDown(focused(), { key: "Enter", isComposing: true });
    assert.equal(at(), "0,0");
    fireEvent.compositionEnd(focused());
    key("Enter");
    assert.deepEqual([shows(0, 0), at()], ["\u308d", "1,0"]);
  });

  it("keeps the cell open when it can't be read, with the reason, wherever you go", () => {
    const acts: (readonly GridChange[])[] = [];
    render(<House acts={acts} />);
    press(0, 1);
    type("lots");
    key("Enter");
    assert.deepEqual([at(), focused().value, heard()], ["0,1", "lots", "\u201clots\u201d isn't a number"]);
    press(2, 2);
    assert.equal(focused().value, "lots");
    type("-5");
    key("Enter");
    assert.equal(heard(), "Below nothing");
    act(() => focused().blur());
    assert.equal(cell(0, 1).querySelector("textarea")?.value, "-5");
    assert.equal(acts.length, 0);
  });

  it("says no to a cell that can't be changed", () => {
    render(<House />);
    press(0, 3);
    key("5");
    assert.equal(heard(), "This can't be changed");
    assert.ok(focused().readOnly);
  });

  it("ticks with Space, and picks a choice by typing its start", () => {
    const acts: (readonly GridChange[])[] = [];
    render(<House acts={acts} />);
    press(1, 4);
    assert.equal(focused().getAttribute("aria-checked"), "false");
    key(" ");
    assert.equal(focused().getAttribute("aria-checked"), "true");
    press(0, 5);
    key("Enter");
    assert.equal(screen.getAllByRole("option", { hidden: true }).length, 2);
    key("ArrowDown");
    key("Enter");
    type("the s");
    key("Enter");
    assert.deepEqual(plain(acts), ["garden.open false>true", "loft.view sea>hill", "garden.view hill>sea"]);
  });

  it("pastes a block as one act, refuses by cell, and says what didn't fit", () => {
    const acts: (readonly GridChange[])[] = [];
    render(<House acts={acts} />);
    press(1, 1);
    paste("1\tmany\t3\n4\t5\t6\n7\t8\t9\n");
    assert.deepEqual(plain(acts), ["garden.may 80>1 bothy.may 60>4 bothy.june 70>5"]);
    assert.equal(
      heard(),
      "3 cells pasted. 1 cell refused: \u201cmany\u201d isn't a number. 2 can't be changed. 1 row didn't fit",
    );
    assert.ok(cell(1, 2).hasAttribute("data-refused"));
    assert.equal(selected(), 6);
    // What was typed is still there to be put right.
    press(1, 2);
    key("Enter");
    assert.equal(focused().value, "many");
    key("Escape");
    key("Escape");
    assert.ok(!cell(1, 2).hasAttribute("data-refused"));
  });

  it("copies what's selected, one value fills it, and undo takes it back", () => {
    const acts: (readonly GridChange[])[] = [];
    render(<House acts={acts} />);
    press(0, 0);
    press(1, 1, { shiftKey: true });
    const data = new Map<string, string>();
    fireEvent.copy(focused(), { clipboardData: { setData: (kind: string, text: string) => data.set(kind, text) } });
    assert.equal(data.get("text/plain"), "Loft\t100\nGarden\t80");
    press(0, 1);
    press(2, 2, { shiftKey: true });
    paste("50");
    assert.equal(acts[0].length, 6);
    key("z", { ctrlKey: true });
    assert.deepEqual([shows(2, 2), selected(), heard()], ["70", 6, "Undone"]);
    key("y", { ctrlKey: true });
    assert.equal(shows(2, 2), "50");
    key("Delete");
    assert.equal(shows(0, 1), "");
  });

  it("marks what's saving, and puts it back with the reason and another go", async () => {
    const answers: Answer[] = [];
    render(<House answers={answers} />);
    press(0, 1);
    type("90");
    key("Enter");
    assert.deepEqual([shows(0, 1), cell(0, 1).getAttribute("aria-busy")], ["90", "true"]);
    press(0, 1);
    await answers[0].no("No connection");
    assert.deepEqual([shows(0, 1), heard(), at(), selected()], ["100", "Not saved. No connection", "0,1", 1]);
    fireEvent.click(screen.getByText("Try again"));
    assert.deepEqual([shows(0, 1), answers.length, at()], ["90", 2, "0,1"]);
    await answers[1].ok();
    assert.deepEqual([shows(0, 1), cell(0, 1).getAttribute("aria-busy")], ["90", null]);
  });

  it("keeps the selection on its rows and what's being typed, whatever comes from outside", () => {
    const acts: (readonly GridChange[])[] = [];
    render(<House acts={acts} />);
    press(1, 1);
    type("81");
    setRooms((now) => [now[2], { ...now[0], may: 1 }, { ...now[1], may: 7 }]);
    assert.deepEqual([at(), focused().value], ["2,1", "81"]);
    key("Enter", { shiftKey: true });
    assert.deepEqual(plain(acts), ["garden.may 7>81"]);
    assert.equal(at(), "1,1");
  });

  it("doesn't write back what was only opened", () => {
    const acts: (readonly GridChange[])[] = [];
    render(<House acts={acts} />);
    press(0, 1);
    key("F2");
    setRooms((now) => now.map((room) => ({ ...room, may: 7 })));
    key("Enter");
    assert.deepEqual([acts.length, shows(0, 1)], [0, "7"]);
  });

  it("puts in what the cell opened with, if the cell holds something else by now", () => {
    const acts: (readonly GridChange[])[] = [];
    render(<House acts={acts} />);
    press(0, 1);
    key("F2");
    setRooms((now) => now.map((room) => ({ ...room, may: 7 })));
    type("10");
    type("100");
    key("Enter");
    assert.deepEqual(plain(acts), ["loft.may 7>100"]);
  });

  it("copies and pastes an empty cell", () => {
    const acts: (readonly GridChange[])[] = [];
    render(<House acts={acts} />);
    setRooms((now) => now.map((room) => (room.id === "garden" ? { ...room, may: null } : room)));
    press(1, 1);
    let text = "";
    const setData = (kind: string, given: string): void => {
      if (kind === "text/plain") text = given;
    };
    fireEvent.copy(focused(), { clipboardData: { setData } });
    press(0, 1);
    paste(text);
    assert.deepEqual(plain(acts), ["loft.may 100>null"]);
  });

  it("says why it can't undo, and leaves what someone else has changed", () => {
    const acts: (readonly GridChange[])[] = [];
    render(<House acts={acts} />);
    press(0, 1);
    type("1");
    key("Enter");
    type("2");
    key("Enter");
    setRooms((now) => now.filter((room) => room.id !== "garden"));
    key("z", { ctrlKey: true });
    assert.deepEqual([acts.length, heard()], [2, "Nothing done: a cell this changed isn't here now, or is locked"]);
    setRooms(() => [{ ...start[0], may: 99 }, { ...start[1], may: 2 }, start[2]]);
    key("z", { ctrlKey: true });
    assert.deepEqual([plain(acts)[2], heard()], ["garden.may 2>80", "Undone"]);
    key("z", { ctrlKey: true });
    assert.deepEqual([acts.length, shows(0, 1), heard()], [3, "99", "1 cell has changed since, and was left"]);
  });

  it("marks a refusal once its row is back, with what was typed", async () => {
    const answers: Answer[] = [];
    render(<House answers={answers} />);
    press(0, 1);
    type("90");
    key("Enter");
    setRooms((now) => now.slice(1));
    await answers[0].no("No connection");
    assert.equal(document.querySelector(".anwyn-grid-said")?.textContent, "Not saved. No connection");
    setRooms(() => start);
    assert.ok(cell(0, 1).hasAttribute("data-refused"));
    press(0, 1);
    key("F2");
    assert.equal(focused().value, "90");
  });

  it("copies what's shown in rows with the same key, and doesn't change them", () => {
    const acts: (readonly GridChange[])[] = [];
    const twice = [start[0], start[1], { ...start[2], id: "loft" }];
    const warn = console.warn;
    console.warn = () => undefined;
    render(<House acts={acts} rows={twice} />);
    console.warn = warn;
    press(0, 1);
    let text = "";
    const setData = (kind: string, given: string): void => {
      if (kind === "text/plain") text = given;
    };
    fireEvent.copy(focused(), { clipboardData: { setData } });
    assert.equal(text, "100");
    paste("5");
    key("Delete");
    assert.deepEqual([acts.length, focused().readOnly, heard()], [0, true, "This can't be changed"]);
    press(1, 1);
    paste("5");
    assert.deepEqual(plain(acts), ["garden.may 80>5"]);
  });

  it("asks before the page is left only while something isn't saved, and sends it as the page goes", async () => {
    const acts: (readonly GridChange[])[] = [];
    const answers: Answer[] = [];
    const { unmount } = render(<House acts={acts} answers={answers} />);
    const asks = (): boolean => !window.dispatchEvent(new window.Event("beforeunload", { cancelable: true }));
    assert.equal(asks(), false);
    press(0, 1);
    type("90");
    assert.equal(asks(), true);
    key("Enter");
    assert.equal(asks(), true);
    await answers[0].ok();
    assert.equal(asks(), false);
    press(0, 1);
    type("91");
    key("Enter");
    press(0, 1);
    type("92");
    act(() => void window.dispatchEvent(new window.Event("pagehide")));
    assert.deepEqual(plain(acts).slice(1), ["loft.may 90>91", "loft.may 91>92"]);
    await answers[1].ok();
    await answers[2].ok();
    assert.equal(asks(), false);
    press(1, 1);
    type("70");
    unmount(); // what was being typed is put in
    assert.deepEqual([plain(acts)[3], asks()], ["garden.may 80>70", true]);
    await answers[3].ok();
    assert.equal(asks(), false);
  });

  it("keeps the focus when its row goes, when all go, and when they come back", () => {
    render(<House />);
    press(1, 1);
    type("81");
    setRooms((now) => now.filter((room) => room.id !== "garden"));
    assert.deepEqual([at(), heard()], ["1,1", "That row was taken away. You had typed \u201c81\u201d"]);
    setRooms(() => []);
    assert.equal(at(), "grid");
    setRooms(() => start);
    assert.equal(at(), "2,1");
  });

  it("can't be edited without onChange, and leaves nothing behind", () => {
    const { unmount } = render(<House onChange={undefined} />);
    act(() => screen.getByRole("textbox").focus());
    key("ArrowRight");
    key("Delete");
    assert.equal(shows(0, 1), "100");
    unmount();
    assertClean();
  });
});
