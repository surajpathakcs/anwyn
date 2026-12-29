import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs, resize } from "../../test/stubs";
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

  it("says which side of a narrow list has more tabs", () => {
    render(<Tabs label="Numbers" tabs={tabs} />);
    const list = screen.getByRole("tablist");
    Object.defineProperty(list, "scrollWidth", { configurable: true, value: 300 });
    const sides = (): boolean[] => ["data-anwyn-under", "data-anwyn-more"].map((name) => list.hasAttribute(name));
    const scroll = (left: number): void => {
      list.scrollLeft = left;
      fireEvent.scroll(list);
    };
    act(() => resize(list, 160, 44));
    assert.deepEqual(sides(), [false, true]);
    scroll(70);
    assert.deepEqual(sides(), [true, true]);
    scroll(140);
    assert.deepEqual(sides(), [true, false]);
    scroll(-140); // from right to left
    assert.deepEqual(sides(), [true, false]);
    scroll(0);
    act(() => resize(list, 300, 44));
    assert.deepEqual(sides(), [false, false]);
  });

  it("glides from the height it was seen at to the new one", () => {
    render(<Tabs label="Numbers" tabs={tabs} />);
    const box = document.querySelector<HTMLElement>(".anwyn-tabs-panels");
    assert.ok(box);
    let height = 40;
    Object.defineProperty(box, "offsetHeight", { configurable: true, get: () => height });
    const glides: unknown[] = [];
    box.animate = (frames) => {
      glides.push((frames as { height: string[] }).height);
      return { cancel: () => undefined } as Animation;
    };
    act(() => resize(box, 300, 40));
    height = 90; // the new panel's, as soon as it's in the page
    fireEvent.click(screen.getByRole("tab", { name: "Two" }));
    assert.deepEqual(glides, [["40px", "90px"]]);
  });

  it("is a plain switch without contents, and leaves nothing behind", () => {
    const { unmount } = render(<Tabs label="Numbers" tabs={tabs.map(({ id, label }) => ({ id, label }))} />);
    assert.equal(document.querySelector('[role="tabpanel"]'), null);
    assert.equal(screen.getByRole("tab", { name: "One" }).getAttribute("aria-controls"), null);
    unmount();
    assertClean();
  });
});
