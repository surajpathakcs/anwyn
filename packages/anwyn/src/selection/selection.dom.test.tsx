import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode, useState, type ReactElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs } from "../../test/stubs";
import { Selection, type SelectionProps } from "./index";

const all = ["One", "Two", "Three", "Four"];
const shared = { keyOf: (x: string) => x, nameOf: (x: string) => x, label: "Numbers" };
const Numbers = (props: Partial<SelectionProps<string>>): ReactElement => (
  <Selection items={all} actions={[]} {...shared} {...props}>
    {(x) => <em>{x}!</em>}
  </Selection>
);
const picked = (): (string | null)[] =>
  screen.getAllByRole("checkbox", { checked: true }).map((box) => box.getAttribute("aria-label"));
const toolbar = (): HTMLElement => screen.getByRole("toolbar", { hidden: true });

describe("Selection", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("names everything, and passes props and ref to the root", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <StrictMode>
        <Numbers ref={ref} className="c" data-x="1" defaultSelected={["Two"]} />
      </StrictMode>,
    );
    assert.equal(ref.current?.className, "anwyn-selection c");
    assert.equal(ref.current.dataset.x, "1");
    assert.ok(screen.getByRole("group", { name: "Numbers" }));
    assert.ok(screen.getByRole("toolbar", { name: "1 selected" }));
    assert.deepEqual(picked(), ["Two"]);
  });

  it("picks by click, by shift-click and by key, in order", () => {
    const seen: string[][] = [];
    render(<Numbers onSelectedChange={(keys) => seen.push(keys)} />);
    assert.ok(toolbar().hasAttribute("inert"));
    fireEvent.click(screen.getByText("Three!"));
    fireEvent.click(screen.getByText("One!"), { shiftKey: true });
    fireEvent.click(screen.getByRole("checkbox", { name: "Two" }));
    fireEvent.keyDown(screen.getByRole("checkbox", { name: "Two" }), { key: "a", ctrlKey: true });
    assert.equal(toolbar().hasAttribute("inert"), false);
    fireEvent.keyDown(screen.getByRole("checkbox", { name: "Two" }), { key: "Escape" });
    assert.deepEqual(seen, [["Three"], ["Three", "Two", "One"], ["Three", "One"], ["Three", "One", "Two", "Four"], []]);
    assert.ok(toolbar().hasAttribute("inert"));
  });

  it("stays where selected says", () => {
    render(<Numbers selected={["Two"]} />);
    fireEvent.click(screen.getByText("Three!"));
    assert.deepEqual(picked(), ["Two"]);
  });

  it("forgets removed items, and gives the focus back to the tiles", () => {
    function Deletes(): ReactElement {
      const [items, setItems] = useState(all);
      const remove = (keys: string[]): void => setItems(items.filter((x) => !keys.includes(x)));
      return <Numbers items={items} actions={[{ id: "delete", label: "Delete", onSelect: remove }]} />;
    }
    render(<Deletes />);
    fireEvent.click(screen.getByText("One!"));
    screen.getByRole("button", { name: "Delete" }).focus();
    fireEvent.keyDown(toolbar(), { key: "ArrowRight" });
    assert.equal(document.activeElement?.getAttribute("aria-label"), "Clear selection");
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    assert.equal(screen.getAllByRole("checkbox").length, 3);
    assert.equal(document.activeElement.getAttribute("aria-label"), "Two");
    assert.ok(toolbar().hasAttribute("inert"));
  });

  it("leaves nothing behind", () => {
    const { unmount } = render(<Numbers />);
    fireEvent.click(screen.getByText("One!"));
    unmount();
    assertClean();
  });
});
