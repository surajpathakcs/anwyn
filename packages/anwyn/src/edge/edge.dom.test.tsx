import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode, createRef, type ReactElement } from "react";
import { act, cleanup, render } from "@testing-library/react";
import { assertClean, resetStubs, setMedia } from "../../test/stubs";
import { Edge } from "./index";

const lit = (el: HTMLElement): boolean => el.style.getPropertyValue("--anwyn-edge-ring") !== "";
const soon = (ms = 5): Promise<void> => act(() => new Promise<void>((done) => setTimeout(done, ms)));
const real = ["offsetWidth", "offsetHeight"].map(
  (name) => [name, Object.getOwnPropertyDescriptor(HTMLElement.prototype, name)] as const,
);

// With reduced motion the light is there or it isn't, which is all jsdom can tell.
describe("Edge", () => {
  beforeEach(() => {
    resetStubs();
    setMedia("(prefers-reduced-motion: reduce)", true);
    for (const [name] of real) Object.defineProperty(HTMLElement.prototype, name, { configurable: true, value: 100 });
  });
  afterEach(() => {
    cleanup();
    for (const [name, was] of real) if (was) Object.defineProperty(HTMLElement.prototype, name, was);
  });

  it("is lit always, and leaves nothing behind", () => {
    const ref = createRef<HTMLDivElement>();
    const { container, unmount } = render(
      <StrictMode>
        <Edge ref={ref} className="c" id="x">
          <p>Card</p>
        </Edge>
      </StrictMode>,
    );
    const el = container.firstElementChild as HTMLElement;
    assert.ok(ref.current === el && el.id === "x" && el.classList.contains("c"));
    assert.ok(lit(el));
    unmount();
    assertClean();
  });

  it("is lit while its element is busy", async () => {
    const card = (busy: boolean) => (
      <Edge when="busy">
        <p aria-busy={busy}>Card</p>
      </Edge>
    );
    const { container, rerender } = render(card(false));
    const el = container.firstElementChild as HTMLElement;
    assert.equal(lit(el), false);
    rerender(card(true));
    await soon();
    assert.equal(lit(el), false, "work of a moment has no light");
    await soon(200);
    assert.ok(lit(el));
    rerender(card(false));
    await soon();
    assert.equal(lit(el), false);
  });

  it("goes with its element", async () => {
    const { container, rerender } = render(
      <Edge>
        <p>Card</p>
      </Edge>,
    );
    const el = container.firstElementChild as HTMLElement;
    assert.ok(lit(el));
    rerender(<Edge>{null as unknown as ReactElement}</Edge>);
    await soon();
    assert.equal(lit(el), false);
  });

  it("is dark with when=once, which is over before it began", () => {
    const { container } = render(
      <Edge when="once">
        <p>Card</p>
      </Edge>,
    );
    assert.equal(lit(container.firstElementChild as HTMLElement), false);
  });
});
