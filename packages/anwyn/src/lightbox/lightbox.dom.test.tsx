import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs } from "../../test/stubs";
import { Lightbox } from "./index";

const photos = [1, 2, 3].map((n) => ({
  src: `${String(n)}.jpg`,
  alt: `Room ${String(n)}`,
  width: 900,
  height: 1100,
  caption: `Number ${String(n)}`,
}));
const count = (): string | null | undefined => document.querySelector(".anwyn-lightbox-count")?.textContent;
const press = (name: string): void => void fireEvent.click(screen.getByRole("button", { name }));
const settle = (): Promise<void> => act(() => Promise.resolve());

describe("Lightbox", () => {
  beforeEach(() => {
    resetStubs();
    // jsdom has neither of these.
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
  });
  afterEach(cleanup);

  it("passes props and ref to the root, and opens the pressed photo", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <StrictMode>
        <Lightbox ref={ref} className="c" data-x="1" photos={photos} />
      </StrictMode>,
    );
    assert.equal(ref.current?.className, "anwyn-lightbox c");
    assert.equal(ref.current.dataset.x, "1");
    press("Room 2");
    assert.ok(screen.getByRole("dialog", { name: "Photos" }));
    assert.equal(count(), "2 of 3");
    assert.ok(screen.getByText("Number 2"));
  });

  it("goes by arrows and keys, and stops at the ends", () => {
    const seen: (number | null)[] = [];
    render(<Lightbox photos={photos} onOpenChange={(at) => seen.push(at)} />);
    press("Room 1");
    const dialog = screen.getByRole("dialog");
    press("Previous photo");
    press("Next photo");
    fireEvent.keyDown(dialog, { key: "End" });
    fireEvent.keyDown(dialog, { key: "ArrowRight" });
    fireEvent.keyDown(dialog, { key: "ArrowLeft" });
    assert.deepEqual(seen, [0, 1, 2, 1]);
    assert.equal(count(), "2 of 3");
  });

  it("closes, returns the focus to the photo last shown, and leaves nothing behind", async () => {
    const { unmount } = render(<Lightbox photos={photos} />);
    press("Room 1");
    press("Next photo");
    press("Close");
    await settle();
    assert.equal(screen.queryByRole("dialog"), null);
    assert.ok(document.activeElement === screen.getByRole("button", { name: "Room 2" }));
    unmount();
    assertClean();
  });

  it("opens from your own layout, stays where open says, and takes your words", () => {
    const { rerender } = render(
      <Lightbox photos={photos} open={null} labels={{ count: (at, total) => `${String(at)}/${String(total)}` }}>
        {(_, i, open) => (
          <button type="button" onClick={open}>
            See {i + 1}
          </button>
        )}
      </Lightbox>,
    );
    press("See 2");
    assert.equal(screen.queryByRole("dialog"), null);
    rerender(
      <Lightbox photos={photos} open={2} labels={{ count: (at, total) => `${String(at)}/${String(total)}` }}>
        {() => null}
      </Lightbox>,
    );
    assert.equal(count(), "3/3");
  });

  it("goes back to its place when whoever holds open keeps it open after a pull", async () => {
    const asked: (number | null)[] = [];
    render(<Lightbox photos={photos} open={0} onOpenChange={(at) => asked.push(at)} />);
    const stage = screen.getByRole("dialog").querySelector<HTMLElement>(".anwyn-lightbox-stage");
    assert.ok(stage);
    fireEvent.pointerDown(stage, { pointerId: 1, button: 0, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 100, clientY: 400 });
    fireEvent.pointerUp(stage, { pointerId: 1, button: 0, clientX: 100, clientY: 400 });
    assert.deepEqual(asked, [null]);
    assert.equal(stage.style.getPropertyValue("--anwyn-lightbox-y"), "300px");
    // It goes back on a timer of no length, set before this one.
    await act(() => new Promise((resolve) => setTimeout(resolve, 5)));
    assert.equal(stage.style.getPropertyValue("--anwyn-lightbox-y"), "");
  });
});
