import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, pendingTimers, resetStubs, resize } from "../../test/stubs";
import { ScrollArea } from "./index";

const viewport = (): HTMLElement => {
  const el = document.querySelector<HTMLElement>(".anwyn-scroll-viewport");
  assert.ok(el);
  return el;
};
/** Gives it a size, and as much inside as you like. */
const fill = (el: HTMLElement, height: number, total: number): void => {
  Object.defineProperty(el, "scrollHeight", { configurable: true, value: total });
  act(() => resize(el, 300, height));
};

describe("ScrollArea", () => {
  beforeEach(() => {
    resetStubs();
    // jsdom has none.
    Element.prototype.scrollTo = function (this: Element, to?: ScrollToOptions | number) {
      if (typeof to === "object" && to.top !== undefined) this.scrollTop = to.top;
    };
  });
  afterEach(cleanup);

  it("passes props and refs along, and leaves nothing behind", () => {
    const ref = createRef<HTMLDivElement>();
    const view = createRef<HTMLDivElement>();
    let heard = 0;
    const { unmount } = render(
      <StrictMode>
        <ScrollArea ref={ref} viewportRef={view} className="c" data-x="1" label="Log" onScroll={() => heard++}>
          Hello
        </ScrollArea>
      </StrictMode>,
    );
    assert.equal(ref.current?.className, "anwyn-scroll c");
    assert.equal(ref.current.dataset.x, "1");
    assert.ok(view.current === viewport());
    fill(viewport(), 100, 400);
    fireEvent.scroll(viewport());
    assert.equal(heard, 1);
    assert.equal(ref.current.dataset.anwynMoving, "");
    assert.equal(pendingTimers(), 1);
    unmount();
    assertClean();
  });

  it("is a region that takes the focus only while there is something to scroll", () => {
    render(<ScrollArea label="Log" />);
    assert.equal(screen.queryByRole("region"), null);
    assert.equal(viewport().hasAttribute("tabindex"), false);
    fill(viewport(), 100, 400);
    assert.equal(screen.getByRole("region", { name: "Log" }).tabIndex, 0);
    fill(viewport(), 100, 100);
    assert.equal(screen.queryByRole("region"), null);
    assert.equal(viewport().tabIndex, -1);
  });

  it("follows the end until someone scrolls back", () => {
    render(<ScrollArea stickToEnd />);
    const view = viewport();
    fill(view, 100, 400);
    assert.equal(view.scrollTop, 300);
    // More has arrived by the time the first scroll is heard of.
    Object.defineProperty(view, "scrollHeight", { configurable: true, value: 500 });
    fireEvent.scroll(view);
    fill(view, 100, 500);
    assert.equal(view.scrollTop, 400);
    view.scrollTop = 200;
    fireEvent.scroll(view);
    fill(view, 100, 600);
    assert.equal(view.scrollTop, 200);
  });
});
