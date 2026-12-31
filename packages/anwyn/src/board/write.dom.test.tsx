import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode, useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { resetStubs, setMedia } from "../../test/stubs";
import { Board, type BoardColumn } from "./index";

const start: BoardColumn<string>[] = [
  { id: "todo", title: "To do", cards: ["Gate"] },
  { id: "done", title: "Done", cards: [] },
];

function Jobs({ opened, added }: { opened?: string[]; added?: string[] }) {
  const [columns, setColumns] = useState(start);
  return (
    <Board
      label="Jobs"
      columns={columns}
      keyOf={String}
      nameOf={String}
      onColumnsChange={setColumns}
      onAdd={(column) => added?.push(column)}
      // Not a functional update on purpose: several lines must still all arrive.
      onWrite={(text, to) => setColumns(columns.map((c) => (c.id === to ? { ...c, cards: [...c.cards, text] } : c)))}
      onOpen={opened ? (card) => opened.push(card) : undefined}
    >
      {(card) => (
        <>
          {card} <button>Tick</button>
        </>
      )}
    </Board>
  );
}

const add = (): HTMLElement => screen.getByRole("button", { name: "Add to To do" });
const field = (): HTMLTextAreaElement => screen.getByRole("textbox", { name: "What needs doing?" });
const noField = (): boolean => screen.queryByRole("textbox") === null;
const type = (value: string): boolean => fireEvent.input(field(), { target: { value } });
const press = (pressed: string, more?: KeyboardEventInit): boolean =>
  fireEvent.keyDown(field(), { key: pressed, ...more });
const cards = (): (string | null)[] =>
  [...screen.getByRole("list", { name: "To do" }).querySelectorAll(".anwyn-board-card")].map((el) =>
    el.getAttribute("aria-label"),
  );

describe("Board, writing and opening", () => {
  beforeEach(() => {
    resetStubs();
    setMedia("(prefers-reduced-motion: reduce)", true);
  });
  afterEach(cleanup);

  it("keeps a card on enter and leaves a fresh one, and closes when empty or on escape", () => {
    const added: string[] = [];
    render(
      <StrictMode>
        <Jobs added={added} />
      </StrictMode>,
    );
    fireEvent.click(add());
    assert.ok(document.activeElement === field());
    assert.equal(screen.queryByRole("button", { name: "Add to To do" }), null);
    type("Gutter");
    press("Enter", { shiftKey: true }); // a new line, left to the browser
    press("Enter", { isComposing: true });
    assert.deepEqual(cards(), ["Gate"]);
    press("Enter");
    assert.deepEqual(cards(), ["Gate", "Gutter"]);
    assert.equal(field().value, "");
    assert.equal(screen.getByRole("status").textContent, "Added to To do: Gutter");
    press("Enter");
    assert.ok(noField());
    assert.ok(document.activeElement === add());
    fireEvent.click(add());
    type("Not this");
    press("Escape");
    assert.ok(noField());
    assert.ok(document.activeElement === add());
    assert.deepEqual(cards(), ["Gate", "Gutter"]);
    assert.deepEqual(added, []); // onWrite wins
  });

  it("keeps the words when it's left", () => {
    render(<Jobs />);
    fireEvent.click(add());
    type("Beds");
    screen.getByRole("button", { name: "Add to Done" }).focus();
    assert.deepEqual(cards(), ["Gate", "Beds"]);
    assert.ok(noField());
  });

  it("makes a card of each pasted line, up to 50", () => {
    render(<Jobs />);
    fireEvent.click(add());
    const text = Array.from({ length: 60 }, (_, i) => `Job ${i}`).join("\n");
    fireEvent.paste(field(), { clipboardData: { getData: () => text } });
    assert.equal(cards().length, 51);
    assert.equal(cards().at(-1), "Job 49");
  });

  it("opens on a press or enter, not from inside the card or while lifted", () => {
    const opened: string[] = [];
    render(<Jobs opened={opened} />);
    const gate = screen.getByRole("listitem", { name: "Gate" });
    const described = document.getElementById(gate.getAttribute("aria-describedby") ?? "");
    assert.match(described?.textContent ?? "", /Enter opens/);
    fireEvent.click(screen.getByRole("button", { name: "Tick" }));
    assert.deepEqual(opened, []);
    fireEvent.click(gate);
    fireEvent.keyDown(gate, { key: "Enter" });
    assert.deepEqual(opened, ["Gate", "Gate"]);
    fireEvent.keyDown(gate, { key: " " });
    fireEvent.keyDown(gate, { key: "Enter" }); // puts it down
    assert.equal(opened.length, 2);
  });

  it("doesn't open after a drag, even one called off by escape", () => {
    const opened: string[] = [];
    render(<Jobs opened={opened} />);
    const gate = screen.getByRole("listitem", { name: "Gate" });
    fireEvent.pointerDown(gate, { button: 0, pointerId: 1, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 40, clientY: 0 });
    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.pointerUp(window, { pointerId: 1 });
    fireEvent.click(gate);
    assert.deepEqual(opened, []);
  });

  it("says nothing about opening without onOpen", () => {
    render(<Jobs />);
    assert.equal(screen.getByRole("listitem", { name: "Gate" }).hasAttribute("data-anwyn-opens"), false);
    assert.equal(document.body.textContent.includes("Enter opens"), false);
  });
});
