import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode, createRef } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, intersect, resetStubs, setMedia } from "../../test/stubs";
import { Words } from "./index";

const wait = (ms: number): Promise<void> => act(() => new Promise<void>((done) => setTimeout(done, ms)));
const shown = (el: Element): string => el.querySelector(".anwyn-words-now")?.textContent ?? "";
const root = (el: Element): HTMLElement => el.firstElementChild as HTMLElement;

describe("Words", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  // Out of view the words change without being drawn, so this is the order of things alone.
  it("goes through its words once, and stays at the last", async () => {
    const ref = createRef<HTMLElement>();
    const { container, unmount } = render(
      <StrictMode>
        <Words ref={ref} className="c" title="t" effect="ink" when="mount" every={0.2}>
          {["a", "b"]}
        </Words>
      </StrictMode>,
    );
    const el = root(container);
    assert.ok(ref.current === el && el.classList.contains("c") && el.title === "t");
    assert.equal(shown(el), "a");
    await wait(260);
    assert.equal(shown(el), "b");
    assert.ok("anwynResting" in el.dataset);
    await wait(260);
    assert.equal(shown(el), "b");
    unmount();
    assertClean();
  });

  it("begins again with loop, and waits to be seen", async () => {
    const { container } = render(
      <Words loop effect="ink" every={0.2}>
        {["a", "b"]}
      </Words>,
    );
    const el = root(container);
    await wait(260);
    assert.equal(shown(el), "a");
    cleanup();
    const again = render(
      <Words loop when="mount" effect="ink" every={0.2}>
        {["a", "b"]}
      </Words>,
    );
    await wait(260);
    assert.equal(shown(root(again.container)), "b");
    await wait(210);
    assert.equal(shown(root(again.container)), "a");
  });

  it("ends after three times round, or as many as it's told", async () => {
    const { container } = render(
      <Words loop={2} when="mount" effect="ink" every={0.2}>
        {["a", "b"]}
      </Words>,
    );
    const el = root(container);
    // One step in each: React only answers when a wait is over.
    for (let i = 0; i < 3; i++) await wait(260);
    assert.equal(shown(el), "b");
    assert.ok("anwynResting" in el.dataset);
    await wait(260);
    assert.equal(shown(el), "b");
    // The button is still there, and shows them once more.
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    await wait(290);
    assert.equal(shown(el), "a");
    await wait(290);
    assert.equal(shown(el), "b");
    assert.ok("anwynResting" in el.dataset);
  });

  it("is paused by its button, and by a tap but not by a click of the mouse", async () => {
    const { container } = render(
      <Words loop when="mount" effect="ink" every={0.2} labels={{ pause: "Stopp", play: "Weiter" }}>
        {["a", "b"]}
      </Words>,
    );
    const el = root(container);
    fireEvent.click(screen.getByRole("button", { name: "Stopp" }));
    await wait(260);
    assert.equal(shown(el), "a");
    fireEvent.click(screen.getByRole("button", { name: "Weiter" }));
    await wait(290);
    assert.equal(shown(el), "b");
    const tap = (pointerType: string): void => {
      fireEvent.pointerDown(el, { pointerType });
      fireEvent.click(el);
    };
    tap("touch");
    await wait(260);
    assert.equal(shown(el), "b");
    tap("touch");
    tap("mouse");
    await wait(290);
    assert.equal(shown(el), "a");
  });

  it("puts no button in a link or a button", () => {
    render(
      <button>
        <Words loop>{["a", "b"]}</Words>
      </button>,
    );
    assert.equal(screen.getAllByRole("button").length, 1);
  });

  it("changes to another word from the app, and to another list", async () => {
    const { container, rerender } = render(<Words effect="type">Saving</Words>);
    const el = root(container);
    rerender(<Words effect="type">Saved</Words>);
    await wait(10);
    assert.equal(shown(el), "Saved");
    rerender(<Words effect="type">{["one", "two"]}</Words>);
    await wait(10);
    assert.equal(shown(el), "one");
    rerender(<Words effect="type">{[]}</Words>);
    await wait(10);
    assert.equal(shown(el), "");
  });

  it("moves on with the link it is in", async () => {
    const { container } = render(
      <a href="/x">
        <Words when="hover" loop effect="flip">
          {["a", "b"]}
        </Words>
      </a>,
    );
    const link = root(container);
    act(() => link.focus());
    await wait(10);
    assert.equal(shown(link), "b");
  });

  it("stands still with reduced motion, and follows the app at once", async () => {
    setMedia("(prefers-reduced-motion: reduce)", true);
    const { container, rerender, unmount } = render(
      <Words when="mount" every={0.2} effect="ink">
        {["a", "b"]}
      </Words>,
    );
    const el = root(container);
    act(() => intersect(el, true));
    await wait(260);
    assert.equal(shown(el), "a");
    rerender(<Words effect="ink">c</Words>);
    assert.equal(shown(el), "c");
    unmount();
    assertClean();
  });
});
