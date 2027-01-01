import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, frames, intersect, resetStubs, setMedia } from "../../test/stubs";
import { Carousel } from "./index";

const slides = ["Loft", "Stable", "Garden"].map((name) => (
  <a key={name} href={`#${name}`}>
    {name}
  </a>
));
const arrow = (name: string): HTMLElement => screen.getByRole("button", { name });
const mark = (n: number): HTMLElement => screen.getByRole("button", { name: `${n} of 3` });

describe("Carousel", () => {
  beforeEach(() => {
    resetStubs();
    setMedia("(prefers-reduced-motion: reduce)", true);
  });
  afterEach(cleanup);

  it("passes props, className, style and ref to the root, and leaves nothing behind", () => {
    const ref = createRef<HTMLDivElement>();
    const { unmount } = render(
      <StrictMode>
        <Carousel ref={ref} className="c" data-x="1" size="12rem" style={{ color: "inherit" }} label="Rooms">
          {slides}
        </Carousel>
      </StrictMode>,
    );
    assert.equal(screen.getByRole("region", { name: "Rooms" }), ref.current);
    assert.equal(ref.current?.className, "anwyn-carousel c");
    assert.equal(ref.current.dataset.x, "1");
    assert.equal(ref.current.style.getPropertyValue("--anwyn-carousel-size"), "12rem");
    assert.equal(screen.getAllByRole("group").length, 3);
    unmount();
    assert.equal(frames.pending(), 0);
    assertClean();
  });

  it("steps with the arrows, stops at the ends and marks where it is", () => {
    const seen: number[] = [];
    render(
      <Carousel label="Rooms" onIndexChange={(i) => seen.push(i)}>
        {slides}
      </Carousel>,
    );
    assert.equal(arrow("Previous").getAttribute("aria-disabled"), "true");
    fireEvent.click(arrow("Previous"));
    fireEvent.click(arrow("Next"));
    fireEvent.click(mark(3));
    fireEvent.click(arrow("Next"));
    assert.deepEqual(seen, [1, 2]);
    assert.equal(mark(3).getAttribute("aria-current"), "true");
    assert.equal(mark(2).getAttribute("aria-current"), null);
    assert.equal(arrow("Next").getAttribute("aria-disabled"), "true");
    assert.equal(frames.pending(), 0);
  });

  it("follows index without reporting it back", () => {
    const seen: number[] = [];
    const draw = (index: number) => (
      <Carousel label="Rooms" index={index} onIndexChange={(i) => seen.push(i)}>
        {slides}
      </Carousel>
    );
    const { rerender } = render(draw(0));
    rerender(draw(2));
    assert.equal(mark(3).getAttribute("aria-current"), "true");
    assert.deepEqual(seen, []);
  });

  it("puts slides less than half in view out of reach, without losing the focus", () => {
    render(<Carousel label="Rooms">{slides}</Carousel>);
    const [first, second] = screen.getAllByRole("group");
    const link = first.querySelector("a");
    act(() => link?.focus());
    act(() => {
      intersect(first, true, 0.2);
      intersect(second, true, 1);
    });
    assert.ok(first.hasAttribute("inert"));
    assert.ok(!second.hasAttribute("inert"));
    assert.ok(document.activeElement === first.parentElement);
  });
});
