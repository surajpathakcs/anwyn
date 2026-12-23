import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs, setMedia } from "../../test/stubs";
import { SwipeRow } from "./index";

const more = (): HTMLElement => screen.getByRole("button", { name: "More actions" });
const side = (name: string): HTMLElement | null => document.querySelector(`[data-side="${name}"]`);

describe("SwipeRow", () => {
  beforeEach(() => {
    resetStubs();
    setMedia("(prefers-reduced-motion: reduce)", true);
  });
  afterEach(cleanup);

  it("passes props, className and ref to the root, and leaves nothing behind", () => {
    const ref = createRef<HTMLDivElement>();
    const { unmount } = render(
      <StrictMode>
        <SwipeRow ref={ref} className="c" data-x="1" end={[{ id: "a", label: "Later", onSelect: () => undefined }]}>
          Row
        </SwipeRow>
      </StrictMode>,
    );
    assert.equal(ref.current?.className, "anwyn-swipe c");
    assert.equal(ref.current.dataset.x, "1");
    act(() => {
      fireEvent.click(more());
    });
    unmount();
    assertClean();
  });

  it("opens from the button, does the action and closes", () => {
    let done = 0;
    render(
      <SwipeRow end={[{ id: "a", label: "Later", onSelect: () => done++ }]}>
        <p>Row</p>
      </SwipeRow>,
    );
    assert.equal(side("end")?.hasAttribute("inert"), true);
    act(() => {
      fireEvent.click(more());
    });
    assert.equal(more().getAttribute("aria-expanded"), "true");
    assert.equal(side("end")?.hasAttribute("inert"), false);
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "Later" }));
    });
    assert.equal(done, 1);
    assert.equal(more().getAttribute("aria-expanded"), "false");
  });

  it("closes another row, and on Escape", () => {
    const end = [{ id: "a", label: "Later", onSelect: () => undefined }];
    render(
      <>
        <SwipeRow end={end}>One</SwipeRow>
        <SwipeRow end={end}>Two</SwipeRow>
      </>,
    );
    const [first, second] = screen.getAllByRole("button", { name: "More actions" });
    act(() => {
      fireEvent.click(first);
    });
    act(() => {
      fireEvent.click(second);
    });
    assert.equal(second.getAttribute("aria-expanded"), "true");
    assert.equal(first.getAttribute("aria-expanded"), "false");
    act(() => {
      fireEvent.keyDown(document, { key: "Escape" });
    });
    assert.equal(second.getAttribute("aria-expanded"), "false");
  });

  it("reaches the start actions with an arrow key", () => {
    render(
      <SwipeRow start={[{ id: "k", label: "Keep", onSelect: () => undefined }]} end={[]}>
        Row
      </SwipeRow>,
    );
    act(() => {
      fireEvent.keyDown(more(), { key: "ArrowRight" });
    });
    assert.ok(document.activeElement === screen.getByRole("button", { name: "Keep" }));
  });
});
