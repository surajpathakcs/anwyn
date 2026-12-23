import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs } from "../../test/stubs";
import { Accordion } from "./index";

const items = ["One", "Two", "Three"].map((title) => ({ id: title, title, content: `${title}!` }));
const title = (name: string): HTMLElement => screen.getByRole("button", { name });
const openOnes = (): (string | null)[] =>
  screen.queryAllByRole("button", { expanded: true }).map((button) => button.textContent);
const panel = (name: string): HTMLElement => {
  const el = document.getElementById(title(name).getAttribute("aria-controls") ?? "");
  assert.ok(el);
  return el;
};

describe("Accordion", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("has headings and regions, and passes props and ref to the root", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <StrictMode>
        <Accordion ref={ref} className="c" data-x="1" headingLevel={2} items={items} defaultValue={["Two"]} />
      </StrictMode>,
    );
    assert.equal(ref.current?.className, "anwyn-accordion c");
    assert.equal(ref.current.dataset.x, "1");
    assert.equal(screen.getAllByRole("heading", { level: 2 }).length, 3);
    assert.equal(screen.getByRole("region", { name: "Two" }).textContent, "Two!");
    assert.equal(panel("One").getAttribute("hidden"), "until-found");
    assert.equal(panel("Two").hasAttribute("hidden"), false);
  });

  it("keeps one open, or several with multiple", () => {
    const seen: string[][] = [];
    const { rerender } = render(<Accordion items={items} onValueChange={(value) => seen.push(value)} />);
    fireEvent.click(title("One"));
    fireEvent.click(title("Two"));
    assert.deepEqual(openOnes(), ["Two"]);
    assert.equal(panel("One").getAttribute("hidden"), "until-found");
    fireEvent.click(title("Two"));
    assert.deepEqual(seen, [["One"], ["Two"], []]);
    rerender(<Accordion items={items} multiple />);
    fireEvent.click(title("One"));
    fireEvent.click(title("Three"));
    assert.deepEqual(openOnes(), ["One", "Three"]);
  });

  it("stays where value says", () => {
    const { rerender } = render(<Accordion items={items} value={["One"]} />);
    fireEvent.click(title("Two"));
    assert.deepEqual(openOnes(), ["One"]);
    rerender(<Accordion items={items} value={["Three"]} />);
    assert.deepEqual(openOnes(), ["Three"]);
  });

  it("opens what the browser finds", () => {
    render(<Accordion items={items} defaultValue={["One"]} />);
    act(() => void panel("Three").dispatchEvent(new window.Event("beforematch")));
    assert.deepEqual(openOnes(), ["Three"]);
    assert.ok(document.querySelector("[data-anwyn-instant]"));
  });

  it("moves between titles by key, past disabled ones, and leaves nothing behind", async () => {
    const rows = items.map((item) => ({ ...item, disabled: item.id === "Two" }));
    const { unmount } = render(<Accordion items={rows} />);
    title("One").focus();
    fireEvent.keyDown(title("One"), { key: "ArrowDown" });
    assert.ok(document.activeElement === title("Three"));
    fireEvent.keyDown(title("Three"), { key: "Home" });
    assert.ok(document.activeElement === title("One"));
    fireEvent.keyDown(title("One"), { key: "ArrowUp" });
    assert.ok(document.activeElement === title("Three"));
    fireEvent.click(title("Three"));
    unmount();
    await new Promise((done) => setTimeout(done, 20)); // jsdom tells of a moved focus a moment later
    assertClean();
  });
});
