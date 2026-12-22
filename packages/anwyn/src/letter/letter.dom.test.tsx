import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode, createRef } from "react";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { assertClean, frames, intersect, resetStubs, setMedia } from "../../test/stubs";
import { Letter } from "./index";

function find(c: ParentNode, selector: string): HTMLElement {
  const el = c.querySelector<HTMLElement>(selector);
  if (!el) throw new Error(`missing ${selector}`);
  return el;
}
const rootOf = (c: HTMLElement): HTMLElement => find(c, ".anwyn-letter");

/** Puts the letter at `top` (height 400) in an 800px viewport and runs the scroll frame. */
function place(root: HTMLElement, top: number): void {
  root.getBoundingClientRect = () => ({
    top,
    bottom: top + 400,
    left: 0,
    right: 300,
    width: 300,
    height: 400,
    x: 0,
    y: top,
    toJSON: () => ({}),
  });
  window.innerHeight = 800;
  act(() => {
    window.dispatchEvent(new window.Event("scroll"));
    frames.run(2);
  });
}

describe("Letter", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("passes className, style, rest props and ref to the root", () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <Letter ref={ref} className="c" style={{ width: 200 }} data-x="1">
        Hello
      </Letter>,
    );
    const root = rootOf(container);
    assert.equal(ref.current, root);
    assert.ok(root.classList.contains("c"));
    assert.equal(root.style.width, "200px");
    assert.equal(root.dataset.x, "1");
  });

  it("keeps the real content reachable and hides the two pictures", () => {
    const { container } = render(<Letter>Hello</Letter>);
    const sheet = find(container, ".anwyn-letter-sheet");
    assert.match(sheet.textContent, /Hello/);
    assert.equal(sheet.closest("[aria-hidden]"), null);
    const flaps = container.querySelectorAll(".anwyn-letter-flap");
    assert.equal(flaps.length, 2);
    for (const f of flaps) {
      assert.equal(f.getAttribute("aria-hidden"), "true");
      assert.ok(f.hasAttribute("inert"));
    }
  });

  it("opens as it scrolls into place and folds again when scrolled back", () => {
    const calls: boolean[] = [];
    const { container } = render(<Letter onOpenChange={(v) => calls.push(v)}>Hi</Letter>);
    const root = rootOf(container);
    intersect(root, true);
    place(root, 330);
    assert.deepEqual(calls, [true]);
    assert.equal(root.dataset.anwynState, "opening");
    act(() => {
      frames.run(130);
    });
    assert.equal(root.dataset.anwynState, "open");
    assert.ok(root.hasAttribute("data-anwyn-cracked"));
    assert.equal(root.style.getPropertyValue("--anwyn-letter-top"), "");
    place(root, 740);
    assert.equal(root.dataset.anwynState, "folding");
    act(() => {
      frames.run(110);
    });
    assert.equal(root.dataset.anwynState, "folded");
    assert.ok(root.hasAttribute("data-anwyn-cracked"));
  });

  it("stays open with refold={false}", () => {
    const { container } = render(
      <Letter refold={false} defaultOpen>
        Hi
      </Letter>,
    );
    const root = rootOf(container);
    intersect(root, true);
    place(root, 740);
    assert.equal(root.dataset.anwynState, "open");
  });

  it("when controlled, only asks, and moves when the prop changes", () => {
    const calls: boolean[] = [];
    const { container, rerender } = render(
      <Letter open={false} onOpenChange={(v) => calls.push(v)}>
        Hi
      </Letter>,
    );
    const root = rootOf(container);
    intersect(root, true);
    place(root, 330);
    assert.deepEqual(calls, [true]);
    assert.equal(root.dataset.anwynState, "folded");
    rerender(
      <Letter open onOpenChange={(v) => calls.push(v)}>
        Hi
      </Letter>,
    );
    assert.equal(root.dataset.anwynState, "opening");
  });

  it("opens when focus moves into it", () => {
    const { container } = render(
      <Letter>
        <a href="#x">link</a>
      </Letter>,
    );
    const root = rootOf(container);
    intersect(root, true);
    fireEvent.focusIn(find(container, ".anwyn-letter-sheet a"));
    assert.equal(root.dataset.anwynState, "opening");
  });

  it("is already open when you reload below it", () => {
    const { container } = render(<Letter>Hi</Letter>);
    const root = rootOf(container);
    intersect(root, true);
    place(root, -500);
    assert.equal(root.dataset.anwynState, "open");
    assert.ok(root.hasAttribute("data-anwyn-cracked"));
  });

  it("lies open with reduced motion and schedules nothing", () => {
    setMedia("(prefers-reduced-motion: reduce)", true);
    const { container, unmount } = render(<Letter>Hi</Letter>);
    assert.equal(rootOf(container).dataset.anwynState, "still");
    assert.equal(frames.pending(), 0);
    unmount();
    assertClean();
  });

  it("leaves nothing running when unmounted mid-opening, and works in StrictMode", () => {
    const { container, unmount } = render(
      <StrictMode>
        <Letter>Hi</Letter>
      </StrictMode>,
    );
    const root = rootOf(container);
    intersect(root, true);
    place(root, 330);
    act(() => {
      frames.run(20);
    });
    assert.equal(root.dataset.anwynState, "opening");
    unmount();
    assertClean();
  });
});
