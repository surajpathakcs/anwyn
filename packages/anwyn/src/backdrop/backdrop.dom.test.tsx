import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode, createRef } from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import { assertClean, frames, intersect, resetStubs, resize } from "../../test/stubs";
import { Backdrop } from "./index";

const settle = async (root: Element): Promise<void> => {
  await act(async () => {
    // The kind is a file of its own.
    await new Promise((resolve) => setTimeout(resolve, 250));
    resize(root.querySelector("canvas") ?? root, 400, 300);
    intersect(root, true);
    frames.run(3);
  });
};

// jsdom has no layout, and so no boxes for its text.
Range.prototype.getBoundingClientRect = () => document.body.getBoundingClientRect();

describe("Backdrop", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("passes native props and ref to the root, and lays its children over the picture", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Backdrop ref={ref} className="c" style={{ minHeight: 300 }} id="b">
        <button type="button">Book</button>
      </Backdrop>,
    );
    const root = ref.current;
    assert.ok(root);
    assert.ok(root.classList.contains("c") && root.id === "b" && root.style.minHeight === "300px");
    assert.ok(screen.getByRole("button", { name: "Book" }));
    assert.equal(root.querySelector("canvas")?.closest("[aria-hidden]")?.getAttribute("aria-hidden"), "true");
  });

  it("without WebGL keeps the still picture and rests", async () => {
    const { container } = render(<Backdrop kind="leaves">x</Backdrop>);
    const root = container.firstElementChild as HTMLElement;
    await settle(root);
    assert.equal(root.dataset.anwynState, "still");
    assert.equal(frames.pending(), 0);
  });

  it("goes from kind to kind, also before one has come", async () => {
    const { container, rerender } = render(<Backdrop kind="leaves">x</Backdrop>);
    rerender(<Backdrop kind="water">x</Backdrop>);
    rerender(
      <Backdrop kind="mist" pace={Number.NaN} strength={Number.NaN}>
        x
      </Backdrop>,
    );
    const root = container.firstElementChild as HTMLElement;
    await settle(root);
    assert.equal(root.dataset.anwynKind, "mist");
    assert.equal(root.style.getPropertyValue("--anwyn-backdrop-strength"), "1");
  });

  it("leaves nothing behind", async () => {
    const { container, unmount } = render(
      <StrictMode>
        <Backdrop>x</Backdrop>
      </StrictMode>,
    );
    await settle(container.firstElementChild as HTMLElement);
    unmount();
    assertClean();
  });
});
