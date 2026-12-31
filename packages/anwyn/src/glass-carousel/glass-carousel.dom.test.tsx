import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, frames, resetStubs, setMedia } from "../../test/stubs";
import { GlassCarousel } from "./index";

const items = ["Ridge", "Burn", "Stacks"].map((title) => ({
  src: `/${title}.jpg`,
  alt: `${title} in rain`,
  title,
  href: `#${title}`,
}));
const press = (name: string): void => void fireEvent.click(screen.getByRole("button", { name }));

describe("GlassCarousel", () => {
  beforeEach(() => {
    resetStubs();
    setMedia("(prefers-reduced-motion: reduce)", true);
  });
  afterEach(cleanup);

  it("passes props, className, style and ref to the root, and leaves nothing behind", () => {
    const ref = createRef<HTMLDivElement>();
    const { unmount } = render(
      <StrictMode>
        <GlassCarousel ref={ref} className="c" data-x="1" style={{ color: "inherit" }} label="Walks" items={items} />
      </StrictMode>,
    );
    assert.equal(screen.getByRole("region", { name: "Walks" }), ref.current);
    assert.equal(ref.current?.className, "anwyn-glass c");
    assert.equal(ref.current.dataset.x, "1");
    assert.equal(ref.current.style.color, "inherit");
    assert.equal(ref.current.dataset.anwynState, "still");
    assert.equal(screen.getAllByRole("group").length, 3);
    assert.ok(screen.getByRole("img", { name: "Burn in rain" }));
    unmount();
    assert.equal(frames.pending(), 0);
    assertClean();
  });

  it("goes round with the buttons and says where it is", () => {
    const seen: number[] = [];
    render(<GlassCarousel label="Walks" items={items} onIndexChange={(i) => seen.push(i)} />);
    press("Previous");
    press("Next");
    press("Next");
    assert.deepEqual(seen, [2, 0, 1]);
    assert.ok(screen.getByText("Burn, 2 of 3"));
  });

  it("moves with the arrow keys, Home and End, and leaves other keys alone", () => {
    const seen: number[] = [];
    const { container } = render(<GlassCarousel label="Walks" items={items} onIndexChange={(i) => seen.push(i)} />);
    const room = container.querySelector<HTMLElement>(".anwyn-glass-room");
    assert.ok(room);
    assert.equal(room.tabIndex, 0);
    for (const key of ["ArrowRight", "ArrowLeft", "End", "Home"]) assert.equal(fireEvent.keyDown(room, { key }), false);
    assert.equal(fireEvent.keyDown(room, { key: "ArrowDown" }), true);
    assert.deepEqual(seen, [1, 0, 2, 0]);
  });

  it("leaves a wheel that moves up and down to the page", () => {
    const { container } = render(<GlassCarousel label="Walks" items={items} />);
    const room = container.querySelector<HTMLElement>(".anwyn-glass-room");
    assert.ok(room);
    assert.equal(fireEvent.wheel(room, { deltaY: 80, deltaX: 5 }), true);
    assert.equal(fireEvent.wheel(room, { deltaY: 5, deltaX: 80 }), false);
  });

  it("follows index without reporting it back", () => {
    const seen: number[] = [];
    const draw = (index: number) => (
      <GlassCarousel label="Walks" items={items} index={index} onIndexChange={(i) => seen.push(i)} />
    );
    const { container, rerender } = render(draw(0));
    rerender(draw(2));
    assert.equal(container.querySelector("[data-name][data-on]")?.textContent, "Stacks");
    assert.deepEqual(seen, []);
  });

  it("stays flat, without a word, where there is no WebGL", () => {
    setMedia("(prefers-reduced-motion: reduce)", false);
    const { container } = render(<GlassCarousel label="Walks" items={items} />);
    assert.equal((container.firstElementChild as HTMLElement).dataset.anwynState, "plain");
  });

  it("takes one picture, or none", () => {
    render(<GlassCarousel label="One" items={items.slice(0, 1)} />);
    render(<GlassCarousel label="None" items={[]} />);
    assert.equal(screen.queryByRole("button"), null);
  });
});
