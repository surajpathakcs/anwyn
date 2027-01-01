import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { useState } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs, setMedia } from "../../test/stubs";
import { Sortable } from "./index";

function List({ seen }: { seen?: string[][] }) {
  const [items, setItems] = useState(["Skye", "Khumbu", "Yosemite"]);
  return (
    <Sortable
      className="c"
      data-testid="root"
      label="Places"
      removable
      items={items}
      keyOf={String}
      nameOf={String}
      onItemsChange={(next) => {
        seen?.push(next);
        setItems(next);
      }}
    >
      {(place) => place}
    </Sortable>
  );
}
const order = (): (string | null)[] => screen.getAllByRole("listitem").map((row) => row.textContent);
const handle = (name: string): HTMLElement => screen.getByRole("button", { name: `Move ${name}` });
const key = (name: string, pressed: string): boolean => fireEvent.keyDown(handle(name), { key: pressed });
const heard = (): string => screen.getAllByRole("status").at(-1)?.textContent ?? "";

describe("Sortable", () => {
  beforeEach(() => {
    resetStubs();
    // jsdom has no animations to run; what they'd show is checked in the browser test.
    setMedia("(prefers-reduced-motion: reduce)", true);
    Element.prototype.scrollIntoView = () => undefined;
    Element.prototype.setPointerCapture = () => undefined;
  });
  afterEach(cleanup);

  it("moves by key, keeps the focus and says where things are", () => {
    render(<List />);
    assert.ok(screen.getByTestId("root").classList.contains("c"));
    handle("Skye").focus();
    key("Skye", "ArrowDown"); // not picked up: nothing
    assert.deepEqual(order(), ["Skye", "Khumbu", "Yosemite"]);
    key("Skye", " ");
    assert.match(heard(), /^Skye picked up, 1 of 3/);
    key("Skye", "ArrowDown");
    key("Skye", "ArrowDown");
    key("Skye", "ArrowDown"); // already last
    assert.deepEqual(order(), ["Khumbu", "Yosemite", "Skye"]);
    assert.equal(heard(), "Skye, 3 of 3.");
    assert.ok(document.activeElement === handle("Skye"));
    key("Skye", "Enter");
    assert.equal(heard(), "Skye put down, 3 of 3.");
    assert.equal(handle("Skye").getAttribute("aria-pressed"), "false");
  });

  it("puts it back on escape", () => {
    render(<List />);
    key("Yosemite", " ");
    key("Yosemite", "ArrowUp");
    key("Yosemite", "Escape");
    assert.deepEqual(order(), ["Skye", "Khumbu", "Yosemite"]);
    assert.equal(heard(), "Yosemite put down, 3 of 3.");
  });

  it("moves by pointer, and leaves no styles behind", () => {
    const seen: string[][] = [];
    render(<List seen={seen} />);
    screen.getAllByRole("listitem").forEach((row, i) => {
      Object.defineProperties(row, { offsetTop: { value: i * 50 }, offsetHeight: { value: 40 } });
    });
    fireEvent.pointerDown(handle("Skye"), { button: 0, pointerId: 1, clientY: 200 });
    fireEvent.pointerMove(handle("Skye"), { pointerId: 2, clientY: 400 }); // another finger
    fireEvent.pointerMove(handle("Skye"), { pointerId: 1, clientY: 235 });
    assert.deepEqual(
      screen.getAllByRole("listitem").map((row) => row.style.translate),
      ["0px 35px", "0px -50px", "0px"],
    );
    fireEvent.pointerUp(handle("Skye"), { pointerId: 1 });
    assert.deepEqual(seen, [["Khumbu", "Skye", "Yosemite"]]);
    assert.ok(screen.getAllByRole("listitem").every((row) => row.style.translate === ""));
  });

  it("removes, and undoes to the same place", () => {
    render(<List />);
    fireEvent.click(screen.getByRole("button", { name: "Remove Khumbu" }));
    assert.deepEqual(order(), ["Skye", "Yosemite"]);
    assert.ok(screen.getByText("Khumbu removed"));
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    assert.deepEqual(order(), ["Skye", "Khumbu", "Yosemite"]);
    assert.equal(screen.queryByText("Khumbu removed"), null);
  });

  it("shows what you give it once it's empty, and keeps the focus on the way there", () => {
    function Short() {
      const [items, setItems] = useState(["Skye", "Khumbu"]);
      return (
        <Sortable
          label="Places"
          items={items}
          onItemsChange={setItems}
          keyOf={(name) => name}
          nameOf={(name) => name}
          removable
          empty={
            <p>
              Nowhere to go <button onClick={() => setItems(["Skye", "Khumbu"])}>Start again</button>
            </p>
          }
        >
          {(name) => name}
        </Sortable>
      );
    }
    render(<Short />);
    const first = screen.getByRole("button", { name: "Remove Skye" });
    first.focus();
    fireEvent.click(first);
    assert.equal(document.activeElement?.getAttribute("aria-label"), "Remove Khumbu");
    assert.equal(screen.queryByText("Nowhere to go"), null);
    fireEvent.click(screen.getByRole("button", { name: "Remove Khumbu" }));
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    assert.deepEqual(order(), ["Khumbu"]);
    assert.equal(screen.queryByText("Nowhere to go"), null);
    fireEvent.click(screen.getByRole("button", { name: "Remove Khumbu" }));
    assert.ok(screen.getByText("Nowhere to go"));
    fireEvent.click(screen.getByRole("button", { name: "Start again" }));
    assert.deepEqual(order(), ["Skye", "Khumbu"]);
    assert.equal(screen.queryByRole("button", { name: "Undo" }), null); // or Khumbu could come back twice
  });

  it("leaves nothing running when it unmounts mid-drag, with an undo waiting", () => {
    const { unmount } = render(<List />);
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "Remove Khumbu" }));
    });
    fireEvent.pointerDown(handle("Skye"), { button: 0, pointerId: 1, clientY: 10 });
    unmount();
    assertClean();
  });
});
