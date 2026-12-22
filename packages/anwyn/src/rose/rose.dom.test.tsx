import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode } from "react";
import { cleanup, render } from "@testing-library/react";
import { assertClean, frames, intersect, resetStubs, resize, setMedia } from "../../test/stubs";
import { Rose } from "./index";

describe("Rose", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  // Needs the F2 retrofit of the rose (ref and rest props on the root); F2 turns it on.
  it.todo("passes className, style, rest props and ref to the root");
  // const ref = createRef<HTMLDivElement>();
  // const { container } = render(<Rose ref={ref} className="c" style={{ width: 200 }} data-x="1" />);
  // const root = container.firstElementChild as HTMLDivElement;
  // assert.equal(ref.current, root);
  // assert.ok(root.classList.contains("c"));
  // assert.equal(root.style.width, "200px");
  // assert.equal(root.dataset.x, "1");

  it("copes with no 2D context and leaves nothing running", () => {
    const { container, unmount } = render(
      <StrictMode>
        <Rose />
      </StrictMode>,
    );
    const canvas = container.querySelector("canvas");
    assert.ok(canvas);
    resize(canvas, 300, 400);
    intersect(canvas, true);
    frames.run(3);
    unmount();
    assertClean();
  });

  it("schedules no frames with reduced motion", () => {
    setMedia("(prefers-reduced-motion: reduce)", true);
    const { container } = render(<Rose />);
    const canvas = container.querySelector("canvas");
    assert.ok(canvas);
    resize(canvas, 300, 400);
    intersect(canvas, true);
    assert.equal(frames.pending(), 0);
  });
});
