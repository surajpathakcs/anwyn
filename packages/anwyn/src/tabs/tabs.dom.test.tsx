import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs } from "../../test/stubs";
import { Tabs } from "./index";

const tabs = ["One", "Two", "Three"].map((label) => ({ id: label.toLowerCase(), label, content: `${label}!` }));
const chosen = (): string | null => screen.getByRole("tab", { selected: true }).textContent;

describe("Tabs", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("names everything, and passes props and ref to the root", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <StrictMode>
        <Tabs ref={ref} className="c" data-x="1" label="Numbers" tabs={tabs} />
      </StrictMode>,
    );
    assert.equal(ref.current?.className, "anwyn-tabs c");
    assert.equal(ref.current.dataset.x, "1");
    assert.ok(screen.getByRole("tablist", { name: "Numbers" }));
    assert.equal(screen.getAllByRole("tab").length, 3);
    assert.equal(screen.getByRole("tabpanel", { name: "One" }).textContent, "One!");
  });

  it("chooses by click and by key, and moves the focus along", () => {
    const seen: string[] = [];
    render(<Tabs label="Numbers" tabs={tabs} onValueChange={(id) => seen.push(id)} />);
    fireEvent.click(screen.getByRole("tab", { name: "Two" }));
    assert.equal(chosen(), "Two");
    fireEvent.keyDown(screen.getByRole("tablist"), { key: "End" });
    assert.equal(chosen(), "Three");
    assert.equal(document.activeElement?.textContent, "Three");
    fireEvent.keyDown(screen.getByRole("tablist"), { key: "ArrowRight" });
    fireEvent.click(screen.getByRole("tab", { name: "One" })); // already there
    assert.deepEqual(seen, ["two", "three", "one"]);
    assert.equal(screen.getAllByRole("tab").filter((tab) => tab.tabIndex === 0).length, 1);
  });

  it("stays where value says", () => {
    const { rerender } = render(<Tabs label="Numbers" tabs={tabs} value="two" />);
    fireEvent.click(screen.getByRole("tab", { name: "Three" }));
    assert.equal(chosen(), "Two");
    rerender(<Tabs label="Numbers" tabs={tabs} value="three" />);
    assert.equal(chosen(), "Three");
    assert.equal(screen.getByRole("tablist").dataset.anwynGoing, "right");
  });

  it("is a plain switch without contents, and leaves nothing behind", () => {
    const { unmount } = render(<Tabs label="Numbers" tabs={tabs.map(({ id, label }) => ({ id, label }))} />);
    assert.equal(document.querySelector('[role="tabpanel"]'), null);
    assert.equal(screen.getByRole("tab", { name: "One" }).getAttribute("aria-controls"), null);
    unmount();
    assertClean();
  });
});
