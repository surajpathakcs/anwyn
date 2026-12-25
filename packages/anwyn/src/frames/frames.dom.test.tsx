import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { REDUCED_MOTION } from "../internal/media";
import { assertClean, resetStubs, resize, setMedia } from "../../test/stubs";
import { Browser, Phone, Tablet } from "./index";

describe("Frames", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("give their props and ref to the root, and the page keeps its own", () => {
    let root: HTMLElement | null = null;
    const { unmount } = render(
      <Browser id="x" className="mine" style={{ margin: 3 }} ref={(el) => void (root = el)} width={900} tilt scroll>
        <button type="button">Book</button>
      </Browser>,
      { wrapper: StrictMode },
    );
    const found = document.querySelector<HTMLElement>("#x.mine.anwyn-frames");
    assert.equal(root, found);
    assert.equal(found?.style.margin, "3px");
    assert.equal(found.style.getPropertyValue("--page-w"), "900");
    assert.ok(screen.getByRole("button", { name: "Book" }));
    unmount();
    assertClean();
  });

  it("give what scrolls a stop for Tab and a name, also when it comes later", async () => {
    const tall = Object.getOwnPropertyDescriptor(Element.prototype, "scrollHeight");
    Object.defineProperty(Element.prototype, "scrollHeight", { configurable: true, get: () => 900 });
    try {
      const { rerender } = render(<Phone>{null}</Phone>);
      rerender(
        <Phone>
          <p id="late">Late</p>
        </Phone>,
      );
      // For what watches the page to hear of it.
      await act(() => Promise.resolve());
      act(() => resize(screen.getByText("Late"), 390, 900));
      assert.equal(screen.getByRole("region", { name: "Screen" }).tabIndex, 0);
      rerender(<Phone label="The guest house">x</Phone>);
      assert.ok(screen.getByRole("region", { name: "The guest house" }));
    } finally {
      if (tall) Object.defineProperty(Element.prototype, "scrollHeight", tall);
    }
  });

  it("show the time only over your own page, or when asked", () => {
    const has = (): boolean => document.querySelector(".anwyn-frames-status") !== null;
    const { rerender } = render(<Phone>x</Phone>);
    assert.ok(has());
    rerender(<Phone status={false}>x</Phone>);
    assert.ok(!has());
    rerender(<Phone src="/a.png" label="A" />);
    assert.ok(!has());
    rerender(<Phone src="/a.png" label="A" status="over" />);
    assert.ok(has());
  });

  it("don't play a video by themselves with reduced motion, until asked", () => {
    setMedia(REDUCED_MOTION, true);
    render(<Tablet src="/a.mp4" label="Rain" labels={{ play: "Los", pause: "Halt" }} />);
    fireEvent.click(screen.getByRole("button", { name: "Los" }));
    assert.ok(screen.getByRole("button", { name: "Halt" }));
  });
});
