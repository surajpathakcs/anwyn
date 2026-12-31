import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode, useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs, setMedia } from "../../test/stubs";
import { Board, type BoardColumn, type BoardMove } from "./index";

const start: BoardColumn<string>[] = [
  { id: "todo", title: "To do", cards: ["Gate", "Gutter"] },
  { id: "doing", title: "Doing", cards: ["Beds"] },
  { id: "done", title: "Done", cards: [] },
];

function Jobs({ seen, refuse = false }: { seen?: BoardMove[]; refuse?: boolean }) {
  const [columns, setColumns] = useState(start);
  return (
    <Board
      label="Jobs"
      columns={columns}
      keyOf={String}
      nameOf={String}
      onColumnsChange={(next, move) => {
        seen?.push(move);
        if (!refuse) setColumns(next);
      }}
    >
      {(card) => (
        <>
          {card} <button>Open</button>
        </>
      )}
    </Board>
  );
}

const card = (name: string): HTMLElement => screen.getByRole("listitem", { name });
const key = (name: string, pressed: string): boolean => fireEvent.keyDown(card(name), { key: pressed });
const heard = (): string => screen.getByRole("status").textContent;
const inColumn = (title: string): (string | null)[] =>
  [...screen.getByRole("list", { name: title }).querySelectorAll(".anwyn-board-card")].map((el) =>
    el.getAttribute("aria-label"),
  );

describe("Board", () => {
  beforeEach(() => {
    resetStubs();
    setMedia("(prefers-reduced-motion: reduce)", true);
  });
  afterEach(cleanup);

  it("lifts, carries across and puts down by key, saying each step", () => {
    const seen: BoardMove[] = [];
    render(
      <StrictMode>
        <Jobs seen={seen} />
      </StrictMode>,
    );
    card("Gate").focus();
    key("Gate", "ArrowDown"); // not lifted: on to the next card
    assert.ok(document.activeElement === card("Gutter"));
    key("Gutter", "ArrowUp");
    key("Gate", " ");
    assert.equal(heard(), "Lifted: Gate, To do, 1 of 2");
    key("Gate", "ArrowRight");
    assert.equal(heard(), "Gate, Doing, 1 of 2");
    assert.ok(document.activeElement === card("Gate"));
    key("Gate", "ArrowDown");
    key("Gate", "ArrowRight");
    assert.equal(heard(), "Gate, Done, 1 of 1");
    key("Gate", "ArrowRight"); // no further
    key("Gate", "Enter");
    assert.equal(heard(), "Put down: Gate, Done, 1 of 1");
    assert.deepEqual(inColumn("Done"), ["Gate"]);
    assert.deepEqual(seen.at(-1), { card: "Gate", from: "doing", to: "done", index: 0 });
  });

  it("puts it back on escape", () => {
    render(<Jobs />);
    card("Gutter").focus();
    key("Gutter", " ");
    key("Gutter", "ArrowRight");
    key("Gutter", "Escape");
    assert.equal(heard(), "Put back: Gutter, To do, 2 of 2");
    assert.deepEqual(inColumn("To do"), ["Gate", "Gutter"]);
    assert.ok(document.activeElement === card("Gutter"));
  });

  it("says so when a move is refused", () => {
    render(<Jobs refuse />);
    card("Gate").focus();
    key("Gate", " ");
    key("Gate", "ArrowRight");
    assert.equal(heard(), "It can't go there: Gate, To do, 1 of 2");
    assert.deepEqual(inColumn("Doing"), ["Beds"]);
  });

  it("leaves keys and presses to what's on the card", () => {
    render(<Jobs />);
    const button = screen.getAllByRole("button", { name: "Open" })[0];
    fireEvent.keyDown(button, { key: " " });
    assert.equal(heard(), "");
    fireEvent.pointerDown(button, { button: 0, pointerId: 1 });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 90 });
    assert.equal(document.querySelector(".anwyn-board-layer")?.childElementCount, 0);
  });

  it("leaves nothing behind when it unmounts with a card in hand", () => {
    const { unmount } = render(
      <StrictMode>
        <Jobs />
      </StrictMode>,
    );
    fireEvent.pointerDown(card("Gate"), { button: 0, pointerId: 1, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 40, clientY: 0 });
    assert.equal(document.querySelector(".anwyn-board-layer")?.childElementCount, 1);
    unmount();
    assertClean();
  });
});
