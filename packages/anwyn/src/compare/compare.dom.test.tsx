import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, frames, intersect, resetStubs, resize, setMedia } from "../../test/stubs";
import { Compare } from "./index";

const sides = { before: <p>Then</p>, after: <p>Now</p> };
const slider = (): HTMLInputElement => screen.getByRole("slider", { name: "Compare" });
const root = (): HTMLElement => {
  const el = slider().parentElement;
  assert.ok(el);
  return el;
};
const edge = (): number => Number(root().style.getPropertyValue("--anwyn-compare-at"));

describe("Compare", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("passes props, className and ref to the root, and leaves nothing behind", () => {
    const ref = createRef<HTMLDivElement>();
    const { unmount } = render(
      <StrictMode>
        <Compare ref={ref} className="c" data-x="1" {...sides} />
      </StrictMode>,
    );
    assert.equal(ref.current?.className, "anwyn-compare c");
    assert.equal(ref.current.dataset.x, "1");
    assert.equal(slider().getAttribute("aria-valuetext"), "50% before");
    unmount();
    assertClean();
  });

  it("shows itself once when it comes into view, and tells nobody", () => {
    const seen: number[] = [];
    render(<Compare {...sides} onValueChange={(value) => seen.push(value)} />);
    act(() => intersect(root(), true));
    act(() => frames.run(36));
    assert.ok(edge() > 56);
    act(() => frames.run(150));
    assert.equal(edge(), 50);
    assert.equal(frames.pending(), 0);
    assert.deepEqual(seen, []);
  });

  it("jumps under reduced motion, by keys and by the pointer", () => {
    setMedia("(prefers-reduced-motion: reduce)", true);
    const seen: number[] = [];
    render(<Compare {...sides} onValueChange={(value) => seen.push(value)} />);
    resize(root(), 200, 100);
    act(() => intersect(root(), true));
    fireEvent.change(slider(), { target: { value: "70" } });
    assert.equal(edge(), 70);
    fireEvent.pointerDown(root(), { clientX: 40, button: 0, pointerId: 1, pointerType: "mouse" });
    assert.equal(edge(), 20);
    fireEvent.keyDown(slider(), { key: "Escape" });
    assert.equal(edge(), 70);
    assert.deepEqual(seen, [70, 20, 70]);
    assert.equal(root().dataset.anwynState, "still");
    assert.equal(frames.pending(), 0);
  });

  it("goes where value says", () => {
    setMedia("(prefers-reduced-motion: reduce)", true);
    const { rerender } = render(<Compare {...sides} value={20} />);
    assert.equal(edge(), 20);
    rerender(<Compare {...sides} value={140} />);
    assert.equal(edge(), 100);
    assert.equal(slider().value, "100");
  });
});
