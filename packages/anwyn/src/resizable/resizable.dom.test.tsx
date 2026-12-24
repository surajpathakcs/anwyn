import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode, useState, type ReactElement } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs } from "../../test/stubs";
import { Resizable, ResizablePanel, type ResizableProps } from "./index";

const WIDTH = 1000;
/** jsdom lays nothing out: here every pane is as wide as its share of 1000 px. */
function layOut(): void {
  const wide = (el: HTMLElement): number => (parseFloat(el.style.flexGrow) || 0) * (WIDTH / 100);
  Object.defineProperty(HTMLElement.prototype, "offsetWidth", {
    configurable: true,
    get(this: HTMLElement) {
      return wide(this);
    },
  });
  Element.prototype.getBoundingClientRect = function (this: HTMLElement) {
    return { left: 0, right: 0, top: 0, bottom: 0, width: wide(this), height: 0 } as DOMRect;
  };
}

const sizes = (): number[] =>
  screen.getAllByRole("group", { hidden: true }).map((pane) => Math.round(Number(pane.style.flexGrow) * 100) / 100);
const edge = (index = 0): HTMLElement => screen.getAllByRole("separator")[index];
const drag = (el: HTMLElement, by: number, end: "pointerUp" | "pointerCancel" | null = "pointerUp"): void => {
  fireEvent.pointerDown(el, { clientX: 0, clientY: 0, pointerId: 1, isPrimary: true, button: 0 });
  fireEvent.pointerMove(window, { clientX: by / 2, pointerId: 1, buttons: 1 });
  fireEvent.pointerMove(window, { clientX: by, pointerId: 1, buttons: 1 });
  if (end) fireEvent[end](window, { clientX: by, pointerId: 1 });
};

const Desk = (props: Omit<ResizableProps, "children">): ReactElement => (
  <Resizable {...props}>
    <ResizablePanel label="Folders" defaultSize={20} min={10} collapsible>
      <button type="button">Inbox</button>
    </ResizablePanel>
    <ResizablePanel label="Letters" defaultSize={30} />
    <ResizablePanel label="Reading" />
  </Resizable>
);

describe("Resizable", () => {
  beforeEach(() => {
    resetStubs();
    layOut();
    localStorage.clear();
  });
  afterEach(cleanup);

  it("passes props and ref to the root and to the panes, and names the edges", () => {
    const ref = createRef<HTMLDivElement>();
    const pane = createRef<HTMLDivElement>();
    render(
      <StrictMode>
        <Resizable ref={ref} className="c" data-x="1">
          <ResizablePanel ref={pane} id="mine" className="p" label="Folders" />
          <ResizablePanel label="Letters" />
        </Resizable>
      </StrictMode>,
    );
    assert.equal(ref.current?.className, "anwyn-resize c");
    assert.equal(ref.current.dataset.x, "1");
    assert.equal(pane.current?.className, "anwyn-resize-pane p");
    const line = screen.getByRole("separator", { name: "Between Folders and Letters" });
    assert.equal(line.getAttribute("aria-controls"), "mine");
    assert.equal(line.getAttribute("aria-valuetext"), "Folders 50%");
    assert.equal(line.getAttribute("aria-orientation"), "vertical");
  });

  it("is pulled by hand, and says where it came to rest once", () => {
    const seen: number[][] = [];
    render(<Desk onLayout={(all) => seen.push(all)} />);
    drag(edge(), 100);
    assert.deepEqual(sizes(), [30, 20, 50]);
    assert.deepEqual(seen, [[30, 20, 50]]);
    assert.equal(edge().getAttribute("aria-valuenow"), "30");
    drag(edge(), 150); // pushes on to the third
    assert.deepEqual(sizes(), [45, 10, 45]);
  });

  it("holds at the size it started with", () => {
    render(<Desk />);
    drag(edge(), 100);
    drag(edge(), -94);
    assert.deepEqual(sizes()[0], 20);
  });

  it("goes back on Escape, and stays when the browser takes the pointer", () => {
    render(<Desk />);
    drag(edge(), 100, null);
    assert.deepEqual(sizes(), [30, 20, 50]);
    fireEvent.keyDown(window, { key: "Escape" });
    assert.deepEqual(sizes(), [20, 30, 50]);
    fireEvent.pointerMove(window, { clientX: 200, pointerId: 1, buttons: 1 });
    fireEvent.pointerUp(window, { pointerId: 1 });
    assert.deepEqual(sizes(), [20, 30, 50]);
    drag(edge(), 100, "pointerCancel");
    assert.deepEqual(sizes(), [30, 20, 50]);
  });

  it("folds away by a clear pull, taking the focus out of it", () => {
    render(<Desk />);
    screen.getByRole("button", { name: "Inbox" }).focus();
    drag(edge(), -140);
    assert.deepEqual(sizes(), [10, 40, 50]);
    drag(edge(), -60);
    assert.deepEqual(sizes(), [0, 50, 50]);
    assert.ok(document.activeElement === edge());
    assert.equal(edge().getAttribute("aria-valuetext"), "Folders folded away");
    assert.ok(screen.getAllByRole("group", { hidden: true })[0].hasAttribute("inert"));
  });

  it("moves by key, folds and opens on Enter, and goes back on a double press", () => {
    render(<Desk />);
    const press = (key: string, more = {}): void => void fireEvent.keyDown(edge(), { key, ...more });
    press("ArrowRight");
    press("ArrowRight", { shiftKey: true });
    assert.deepEqual(sizes(), [26, 24, 50]);
    press("Home");
    press("ArrowLeft");
    assert.deepEqual(sizes(), [10, 40, 50], "arrows never fold it");
    press("End");
    assert.deepEqual(sizes(), [80, 10, 10]);
    press("Enter");
    assert.equal(sizes()[0], 0);
    press("Enter");
    assert.equal(sizes()[0], 80);
    fireEvent.doubleClick(edge());
    assert.equal(sizes()[0], 20);
  });

  it("follows collapsed, and can't be folded against it", () => {
    const seen: boolean[] = [];
    const App = ({ folded }: { folded: boolean }): ReactElement => (
      <Resizable>
        <ResizablePanel
          label="Folders"
          defaultSize={20}
          collapsible
          collapsed={folded}
          onCollapsedChange={(now) => seen.push(now)}
        />
        <ResizablePanel label="Letters" />
      </Resizable>
    );
    const { rerender } = render(<App folded />);
    assert.deepEqual(sizes(), [0, 100]);
    rerender(<App folded={false} />);
    assert.deepEqual(sizes(), [20, 80]);
    seen.length = 0;
    fireEvent.keyDown(edge(), { key: "Enter" });
    assert.equal(seen[0], true);
    assert.deepEqual(sizes(), [20, 80], "nobody changed collapsed");
  });

  it("remembers, and forgets what doesn't fit", () => {
    const { unmount } = render(<Desk remember="desk" />);
    drag(edge(), 100);
    unmount();
    const again = render(<Desk remember="desk" />);
    assert.deepEqual(sizes(), [30, 20, 50]);
    again.unmount();
    localStorage.setItem("anwyn-resizable:desk", "[1,2]");
    render(<Desk remember="desk" />);
    assert.deepEqual(sizes(), [20, 30, 50]);
  });

  it("makes room for a pane that comes, and leaves nothing behind", async () => {
    const App = (): ReactElement => {
      const [notes, setNotes] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setNotes(!notes)}>
            Notes
          </button>
          <Resizable>
            <ResizablePanel label="Letters" defaultSize={40} />
            <ResizablePanel label="Reading" />
            {notes && <ResizablePanel label="Notes" defaultSize={20} />}
          </Resizable>
        </>
      );
    };
    const { unmount } = render(<App />);
    fireEvent.keyDown(edge(), { key: "ArrowRight" });
    fireEvent.click(screen.getByRole("button", { name: "Notes" }));
    assert.deepEqual(sizes(), [36, 44, 20]);
    fireEvent.click(screen.getByRole("button", { name: "Notes" }));
    assert.deepEqual(sizes(), [45, 55]);
    unmount();
    // jsdom answers a change of focus with a timer of its own.
    await act(() => new Promise((done) => setTimeout(done, 20)));
    assertClean();
  });
});
