import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { REDUCED_MOTION } from "../internal/media";
import { assertClean, resetStubs, setMedia } from "../../test/stubs";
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
