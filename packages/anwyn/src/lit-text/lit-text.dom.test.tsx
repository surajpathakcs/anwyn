import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode, createRef } from "react";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { assertClean, frames, intersect, resetStubs, setMedia } from "../../test/stubs";
import { LitText } from "./index";

function place(el: Element, box: { top: number; height: number; bottom?: number }): void {
  el.getBoundingClientRect = () =>
    ({
      top: box.top,
      height: box.height,
      bottom: box.bottom ?? box.top + box.height,
      left: 0,
      right: 0,
      width: 0,
      x: 0,
      y: box.top,
    }) as DOMRect;
}
const scroll = (): void => {
  act(() => {
    fireEvent.scroll(window);
    frames.run(1);
  });
};
const pOf = (el: Element): string => (el as HTMLElement).style.getPropertyValue("--anwyn-lit-p");

describe("LitText", () => {
  beforeEach(() => {
    resetStubs();
    window.innerHeight = 1000;
  });
  afterEach(cleanup);

  it("passes className, style, rest props and ref to the root", () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(
      <LitText ref={ref} className="c" style={{ color: "red" }} data-x="1">
        a b
      </LitText>,
    );
    const root = container.firstElementChild as HTMLElement;
    assert.equal(ref.current, root);
    assert.ok(root.classList.contains("anwyn-lit") && root.classList.contains("c"));
    assert.equal(root.style.color, "red");
    assert.equal(root.style.getPropertyValue("--anwyn-lit-n"), "2");
    assert.equal(root.dataset.x, "1");
  });

  it("follows the scroll", () => {
    const { container } = render(<LitText>one two three</LitText>);
    const el = container.firstElementChild as HTMLElement;
    place(el, { top: 550, height: 200 });
    act(() => intersect(el, true));
    act(() => frames.run(1));
    assert.equal(pOf(el), "0.5000");
    assert.equal(el.dataset.anwynState, "live");
    place(el, { top: 250, height: 200 });
    scroll();
    assert.equal(pOf(el), "1.0000");
  });

  it("once freezes lit", () => {
    const { container } = render(<LitText once>one two</LitText>);
    const el = container.firstElementChild as HTMLElement;
    place(el, { top: 250, height: 200 });
    act(() => intersect(el, true));
    act(() => frames.run(1));
    assert.equal(el.dataset.anwynState, "done");
    place(el, { top: 850, height: 200 });
    scroll();
    assert.equal(el.dataset.anwynState, "done");
    assert.equal(pOf(el), "1.0000");
  });

  it("settles when out of view", () => {
    const { container } = render(<LitText>one two</LitText>);
    const el = container.firstElementChild as HTMLElement;
    place(el, { top: -900, height: 100 });
    act(() => intersect(el, false));
    assert.equal(pOf(el), "1.0000");
    place(el, { top: 3000, height: 100 });
    act(() => intersect(el, true));
    act(() => intersect(el, false));
    assert.equal(pOf(el), "0.0000");
  });

  it("is still with reduced motion", () => {
    setMedia("(prefers-reduced-motion: reduce)", true);
    const { container } = render(<LitText>one two</LitText>);
    const el = container.firstElementChild as HTMLElement;
    assert.equal(el.dataset.anwynState, "still");
    fireEvent.scroll(window);
    assert.equal(frames.pending(), 0);
  });

  it("updates two instances independently", () => {
    const { container } = render(
      <>
        <LitText>one two</LitText>
        <LitText>three four</LitText>
      </>,
    );
    const [a, b] = Array.from(container.children);
    place(a, { top: 550, height: 200 });
    place(b, { top: 850, height: 200 });
    act(() => {
      intersect(a, true);
      intersect(b, true);
    });
    act(() => frames.run(1));
    assert.equal(pOf(a), "0.5000");
    assert.equal(pOf(b), "0.0000");
  });

  it("cleans up on unmount, also in StrictMode", () => {
    const { container, unmount } = render(
      <StrictMode>
        <LitText>one two</LitText>
      </StrictMode>,
    );
    const el = container.firstElementChild as HTMLElement;
    place(el, { top: 550, height: 200 });
    act(() => intersect(el, true));
    act(() => frames.run(1));
    unmount();
    assertClean();
  });
});
