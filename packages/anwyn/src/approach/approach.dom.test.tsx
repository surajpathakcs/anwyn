import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import { assertClean, frames, intersect, resetStubs, setMedia } from "../../test/stubs";
import { REDUCED_MOTION } from "../internal/media";
import { Approach } from "./index";

const view = (
  <Approach
    media={<img src="/a.jpg" alt="A glen" />}
    title={
      <>
        The glen
        <br />
        comes
      </>
    }
  >
    <a href="#stay">Stay</a>
    <p>Words</p>
  </Approach>
);
/** An element the test itself has rendered. */
function one(selector: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(selector);
  assert.ok(found, selector);
  return found;
}
const root = (): HTMLElement => one("section");
const words = (): HTMLElement => one(".anwyn-approach-words");

/** Puts the window `px` past the section's top, with 1200 to go in all. */
function scrollTo(px: number): void {
  Object.defineProperty(words(), "offsetTop", { configurable: true, value: 1200 });
  root().getBoundingClientRect = () => ({ top: -px }) as DOMRect;
  act(() => {
    window.dispatchEvent(new window.Event("scroll"));
    frames.step();
  });
}

describe("Approach", () => {
  beforeEach(() => {
    resetStubs();
    // A browser without scroll timelines, so the script's own numbers can be seen.
    Object.defineProperty(globalThis, "CSS", { configurable: true, value: { supports: () => false } });
  });
  afterEach(cleanup);

  it("passes props and ref to the root, and names the title", () => {
    const ref = createRef<HTMLElement>();
    render(<Approach ref={ref} className="c" data-x="1" style={{ zIndex: 2 }} media={null} title="One two" />);
    assert.equal(ref.current?.className, "anwyn-approach c");
    assert.equal(ref.current.dataset.x, "1");
    assert.equal(ref.current.style.zIndex, "2");
    assert.equal(screen.getByRole("heading").textContent, "One two");
  });

  it("renders with nothing but an empty picture", () => {
    render(<Approach media={null} />);
    assert.equal(screen.queryByRole("heading"), null);
    assert.equal(words().childElementCount, 0);
  });

  it("splits the title at a break", () => {
    render(view);
    const halves = [...screen.getByRole("heading").children].map((el) => el.textContent);
    assert.deepEqual(halves, ["The glen", "comes"]);
  });

  it("keeps the words out of reach until they're to be seen", () => {
    render(<StrictMode>{view}</StrictMode>);
    act(() => intersect(root(), true));
    for (const [px, p, away] of [
      [0, "0.0000", true],
      [600, "0.5000", true],
      [1200, "1.0000", false],
    ] as const) {
      scrollTo(px);
      assert.equal(root().style.getPropertyValue("--anwyn-approach-p"), p);
      assert.equal(words().hasAttribute("inert"), away);
    }
    act(() => screen.getByRole("link").focus());
    scrollTo(0);
    assert.ok(document.activeElement === root());
  });

  it("is still with reduced motion, with no frames", () => {
    setMedia(REDUCED_MOTION, true);
    render(view);
    assert.equal(root().dataset.anwynState, "still");
    assert.equal(words().hasAttribute("inert"), false);
    assert.equal(frames.pending(), 0);
  });

  it("plays a video, silently, only in view", () => {
    const seen: string[] = [];
    const proto = window.HTMLMediaElement.prototype;
    const before = Object.getOwnPropertyDescriptors(proto);
    Object.defineProperty(proto, "play", {
      configurable: true,
      value(this: HTMLMediaElement) {
        seen.push(`play ${this.muted}`);
        return Promise.resolve();
      },
    });
    Object.defineProperty(proto, "pause", { configurable: true, value: () => void seen.push("pause") });
    render(<Approach media={<video src="/a.mp4" />} />);
    const media = one(".anwyn-approach-media");
    assert.deepEqual(seen, []);
    act(() => intersect(media, true));
    act(() => intersect(media, false));
    assert.deepEqual(seen, ["play true", "pause"]);
    cleanup();
    Object.defineProperties(proto, { play: before.play, pause: before.pause });
  });

  it("leaves nothing behind", () => {
    const { unmount } = render(<StrictMode>{view}</StrictMode>);
    act(() => intersect(root(), true));
    unmount();
    assertClean();
  });
});
