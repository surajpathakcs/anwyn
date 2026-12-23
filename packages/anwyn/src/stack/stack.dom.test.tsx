import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { REDUCED_MOTION } from "../internal/media";
import { assertClean, frames, intersect, resetStubs, resize, setMedia } from "../../test/stubs";
import { Stack } from "./index";

const root = (): HTMLElement => {
  const el = document.querySelector<HTMLElement>(".anwyn-stack");
  assert.ok(el);
  return el;
};
const items = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>(".anwyn-stack-item")];

describe("Stack", () => {
  beforeEach(() => {
    resetStubs();
    // A browser without scroll timelines, where the script does the moving.
    Object.defineProperty(globalThis, "CSS", { configurable: true, value: { supports: () => false } });
  });
  afterEach(cleanup);

  it("passes props and ref to the root, and is a plain box of cards", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <StrictMode>
        <Stack ref={ref} className="c" data-x="1" style={{ color: "inherit" }} scale={2}>
          <p>One</p>
          <p>Two</p>
        </Stack>
      </StrictMode>,
    );
    assert.ok(ref.current === root());
    assert.equal(root().className, "anwyn-stack c");
    assert.equal(root().dataset.x, "1");
    assert.equal(root().style.color, "inherit");
    assert.equal(root().style.getPropertyValue("--anwyn-stack-scale"), "1");
    assert.equal(screen.queryByRole("list"), null);
    assert.equal(items().length, 2);
  });

  it("is a list with one item a card when asked", () => {
    render(
      <Stack as="ol">
        <p>One</p>
        <p>Two</p>
      </Stack>,
    );
    assert.equal(screen.getByRole("list").tagName, "OL");
    assert.equal(screen.getAllByRole("listitem").length, 2);
  });

  it("without scroll timelines writes how deep each card lies, and leaves nothing behind", () => {
    const { unmount } = render(
      <Stack>
        <p>One</p>
        <p>Two</p>
      </Stack>,
    );
    assert.equal(root().dataset.anwynState, "js");
    const marks = document.querySelectorAll<HTMLElement>(".anwyn-stack-mark");
    // jsdom puts everything at the top of the window: the second card has arrived.
    for (const item of items()) resize(item, 300, 200);
    marks[1].getBoundingClientRect = () => ({ top: 0 }) as DOMRect;
    intersect(root(), true);
    frames.step();
    assert.equal(items()[0].style.getPropertyValue("--anwyn-stack-back"), "1.0000");
    assert.equal(items()[1].style.getPropertyValue("--anwyn-stack-back"), "0.0000");
    unmount();
    assertClean();
  });

  it("keeps every card flat for reduced motion", () => {
    setMedia(REDUCED_MOTION, true);
    const { unmount } = render(
      <Stack>
        <p>One</p>
        <p>Two</p>
      </Stack>,
    );
    assert.equal(root().dataset.anwynState, "still");
    intersect(root(), true);
    assert.equal(frames.pending(), 0);
    unmount();
    assertClean();
  });
});
