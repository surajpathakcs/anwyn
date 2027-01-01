import assert from "node:assert/strict";
import { after, afterEach, before, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode, type ReactElement } from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import { assertClean, resetStubs } from "../../test/stubs";
import { Skeleton } from "./index";

const overlays = (): number => document.querySelectorAll(".anwyn-skeleton-overlay").length;
const copies = (): number => document.querySelectorAll(".anwyn-skeleton-before").length;

// jsdom has no layout and no Web Animations: every line is one box, and every animation waits to be finished.
let running: Animation[] = [];
const finishAll = (): void => {
  for (const animation of running.splice(0)) animation.onfinish?.({} as AnimationPlaybackEvent);
};
const originals = {
  animate: Object.getOwnPropertyDescriptor(Element.prototype, "animate"),
  getAnimations: Object.getOwnPropertyDescriptor(Element.prototype, "getAnimations"),
  getClientRects: Object.getOwnPropertyDescriptor(Range.prototype, "getClientRects"),
};
const restore = (target: object, name: string, was: PropertyDescriptor | undefined): void => {
  if (was) Object.defineProperty(target, name, was);
  else Reflect.deleteProperty(target, name);
};

function Guest({ name, loading }: { name: string; loading: boolean }): ReactElement {
  return (
    <Skeleton loading={loading} label="Loading guest">
      <p id="name">{name}</p>
      <button type="button">Write</button>
    </Skeleton>
  );
}

describe("Skeleton", () => {
  before(() => {
    const define = (target: object, name: string, value: unknown): void => {
      Object.defineProperty(target, name, { configurable: true, writable: true, value });
    };
    define(Element.prototype, "animate", () => {
      const animation = { onfinish: null, cancel: () => undefined } as unknown as Animation;
      running.push(animation);
      return animation;
    });
    define(Element.prototype, "getAnimations", () => []);
    define(Range.prototype, "getClientRects", () => [new DOMRect(0, 0, 80, 20)]);
  });
  after(() => {
    restore(Element.prototype, "animate", originals.animate);
    restore(Element.prototype, "getAnimations", originals.getAnimations);
    restore(Range.prototype, "getClientRects", originals.getClientRects);
  });
  beforeEach(() => {
    resetStubs();
    running = [];
  });
  afterEach(cleanup);

  it("passes props and ref to the root, and draws one overlay", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <StrictMode>
        <Skeleton ref={ref} loading className="c" data-x="1">
          <p>Example</p>
        </Skeleton>
      </StrictMode>,
    );
    assert.equal(ref.current?.className, "anwyn-skeleton c");
    assert.equal(ref.current.dataset.x, "1");
    assert.equal(screen.getByRole("status").textContent, "Loading");
    assert.equal(overlays(), 1);
    assert.equal(document.querySelectorAll(".anwyn-skeleton-bar").length, 1);
  });

  it("makes no show of content that comes at once", () => {
    const { rerender } = render(<Guest loading name="Example" />);
    assert.equal(screen.queryByRole("button"), null);
    rerender(<Guest loading={false} name="Isla" />);
    assert.equal(overlays(), 0);
    assert.equal(running.length, 0);
    assert.ok(screen.getByRole("button", { name: "Write" }));
    assert.equal(screen.getByRole("status").textContent, "");
  });

  it("keeps a still copy of the old content while it loads again, then gives back the focus", async () => {
    const { rerender, unmount } = render(<Guest loading={false} name="Isla" />);
    const button = screen.getByRole("button");
    act(() => button.focus());
    rerender(<Guest loading name="Example" />);
    const copy = document.querySelector(".anwyn-skeleton-before");
    assert.match(copy?.textContent ?? "", /Isla/);
    assert.equal(document.querySelectorAll("#name").length, 1);
    act(() => button.blur()); // as inert does in a browser
    finishAll();
    assert.equal(copies(), 0);

    rerender(<Guest loading={false} name="Isla" />);
    assert.ok(document.activeElement === button);
    unmount();
    // jsdom takes a frame of its own to follow the focus.
    await new Promise((done) => setTimeout(done, 40));
    assertClean();
  });
});
