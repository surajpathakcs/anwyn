import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode, createRef } from "react";
import { act, cleanup, render } from "@testing-library/react";
import { assertClean, intersect, resetStubs, setMedia } from "../../test/stubs";
import { Headline } from "./index";

const real = Object.getOwnPropertyDescriptor(Element.prototype, "animate");
let running: { end: () => void; cancelled: boolean }[] = [];

const settle = (): Promise<void> => act(() => Promise.resolve());
const show = async (el: Element): Promise<void> => {
  act(() => intersect(el, true));
  await settle();
};
const finish = async (): Promise<void> => {
  for (const animation of running) animation.end();
  await act(() => new Promise<void>((done) => setImmediate(done)));
};
const state = (el: Element): string | undefined => (el as HTMLElement).dataset.anwynState;
const count = (el: Element): number => el.querySelectorAll(".anwyn-headline-i").length;

describe("Headline", () => {
  beforeEach(() => {
    resetStubs();
    running = [];
    Element.prototype.animate = () => {
      let end = (): void => {};
      const finished = new Promise<void>((done) => (end = done));
      const one = { end, cancelled: false };
      running.push(one);
      return { finished, cancel: () => (one.cancelled = true) } as unknown as Animation;
    };
  });
  afterEach(() => {
    cleanup();
    if (real) Object.defineProperty(Element.prototype, "animate", real);
  });

  it("splits only while arriving, and keeps the link", async () => {
    let arrived = 0;
    const ref = createRef<HTMLElement>();
    const { container, unmount } = render(
      <StrictMode>
        <Headline ref={ref} className="c" by="letter" onArrive={() => arrived++}>
          Stay <a href="/x">here</a>.
        </Headline>
      </StrictMode>,
    );
    const el = container.firstElementChild;
    assert.ok(el instanceof HTMLElement);
    assert.ok(ref.current === el);
    assert.ok(el.classList.contains("c"));
    assert.equal(state(el), "waiting");
    assert.equal(count(el), 0);
    const link = el.querySelector("a");
    await show(el);
    assert.equal(state(el), "playing");
    assert.equal(count(el), 9);
    assert.ok(el.querySelector("a") === link);
    assert.equal(el.textContent, "Stay here\u2060.");
    await finish();
    assert.equal(state(el), "arrived");
    assert.equal(arrived, 1);
    assert.equal(el.innerHTML, 'Stay <a href="/x">here</a>.');
    assert.ok(el.querySelector("a") === link);
    unmount();
    assertClean();
  });

  it("is simply there when the words change halfway", async () => {
    const { container, rerender } = render(<Headline when="mount">one two</Headline>);
    const el = container.firstElementChild;
    assert.ok(el instanceof HTMLElement);
    await settle();
    assert.equal(state(el), "playing");
    rerender(<Headline when="mount">three</Headline>);
    assert.equal(state(el), "arrived");
    assert.equal(el.innerHTML, "three");
    assert.ok(running.every((a) => a.cancelled));
  });

  it("is there at once with reduced motion", () => {
    setMedia("(prefers-reduced-motion: reduce)", true);
    let arrived = 0;
    const { container, unmount } = render(
      <StrictMode>
        <Headline onArrive={() => arrived++}>one two</Headline>
      </StrictMode>,
    );
    const el = container.firstElementChild;
    assert.ok(el instanceof HTMLElement);
    assert.equal(state(el), "arrived");
    assert.equal(el.innerHTML, "one two");
    assert.equal(arrived, 1);
    assert.equal(running.length, 0);
    unmount();
    assertClean();
  });

  it("arrives again after going below the window, with replay", async () => {
    const { container, unmount } = render(<Headline replay>one</Headline>);
    const el = container.firstElementChild;
    assert.ok(el instanceof HTMLElement);
    await show(el);
    await finish();
    el.getBoundingClientRect = () => ({ top: window.innerHeight + 50 }) as DOMRect;
    act(() => intersect(el, false));
    assert.equal(state(el), "waiting");
    await show(el);
    assert.equal(state(el), "playing");
    unmount();
    assertClean();
  });
});
