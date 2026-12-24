import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { REDUCED_MOTION } from "../internal/media";
import { assertClean, frames, intersect, resetStubs, resize, setMedia } from "../../test/stubs";
import { Sideways } from "./index";

const find = (name: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(name);
  assert.ok(el);
  return el;
};
const root = (): HTMLElement => find(".anwyn-sideways");
const track = (): HTMLElement => find(".anwyn-sideways-track");

/** A 1000px view on a 2500px track, in a window 800 high. */
const size = (): void => {
  Object.defineProperty(document.documentElement, "clientHeight", { configurable: true, value: 800 });
  resize(track(), 2500, 300);
  resize(find(".anwyn-sideways-view"), 1000, 300);
};

const two = (
  <Sideways label="A year">
    <p>One</p>
    <p>Two</p>
  </Sideways>
);

describe("Sideways", () => {
  beforeEach(() => {
    resetStubs();
    Object.defineProperty(globalThis, "CSS", { configurable: true, value: { supports: () => false } });
    window.scrollTo(0, 0);
  });
  afterEach(cleanup);

  it("passes props and ref to the root, with a named region holding a list", () => {
    const ref = createRef<HTMLElement>();
    render(
      <StrictMode>
        <Sideways ref={ref} label="A year" className="c" data-x="1" gap="2rem" style={{ color: "inherit" }}>
          <p>One</p>
          <p>Two</p>
        </Sideways>
      </StrictMode>,
    );
    assert.ok(ref.current === root());
    assert.equal(root().className, "anwyn-sideways c");
    assert.equal(root().dataset.x, "1");
    assert.equal(root().style.color, "inherit");
    assert.equal(root().style.getPropertyValue("--anwyn-sideways-gap"), "2rem");
    assert.ok(screen.getByRole("region", { name: "A year" }));
    assert.equal(screen.getAllByRole("listitem").length, 2);
  });

  it("renders empty without stops", () => {
    render(<Sideways label="Nothing" />);
    assert.equal(screen.queryAllByRole("listitem").length, 0);
  });

  it("carries the track with the page's scroll, and leaves nothing behind", () => {
    const { unmount } = render(two);
    size();
    assert.equal(root().dataset.anwynState, "js");
    assert.equal(root().style.getPropertyValue("--anwyn-sideways-run"), "1500px");
    root().getBoundingClientRect = () => ({ top: -600 }) as DOMRect;
    intersect(root(), true);
    frames.step();
    assert.equal(track().style.translate, "-600px");
    unmount();
    assertClean();
  });

  it("turns a sideways wheel into the page's scroll", () => {
    render(two);
    size();
    const moved: number[] = [];
    window.scrollBy = ((to: ScrollToOptions) => void moved.push(to.top ?? 0)) as typeof window.scrollBy;
    const view = screen.getByRole("region");
    assert.equal(fireEvent.wheel(view, { deltaX: 40 }), false);
    assert.equal(fireEvent.wheel(view, { deltaX: -40 }), true);
    assert.deepEqual(moved, [40]);
  });

  it("goes from stop to stop with the arrows", () => {
    render(two);
    const stops = document.querySelectorAll<HTMLElement>(".anwyn-sideways-stop");
    stops[1].getBoundingClientRect = () => ({ left: 600, right: 900 }) as DOMRect;
    track().style.paddingInlineStart = "40px";
    size();
    const moved: number[] = [];
    window.scrollTo = ((to: ScrollToOptions) => void moved.push(to.top ?? 0)) as typeof window.scrollTo;
    fireEvent.keyDown(screen.getByRole("region"), { key: "ArrowRight" });
    assert.deepEqual(moved, [560]);
  });

  it("is an ordinary scroller for reduced motion", () => {
    setMedia(REDUCED_MOTION, true);
    const { unmount } = render(two);
    size();
    assert.equal(root().dataset.anwynState, "scroll");
    assert.equal(root().style.getPropertyValue("--anwyn-sideways-run"), "");
    intersect(root(), true);
    assert.equal(frames.pending(), 0);
    unmount();
    assertClean();
  });
});
