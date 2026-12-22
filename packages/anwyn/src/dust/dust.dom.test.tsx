import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode, createRef } from "react";
import { cleanup, render } from "@testing-library/react";
import { assertClean, frames, resetStubs } from "../../test/stubs";
import { Dust } from "./index";

describe("Dust", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("passes className, style, rest props and ref to the root; the img gets its attributes", () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <Dust
        ref={ref}
        className="c"
        style={{ color: "red" }}
        data-x="1"
        src="/a.jpg"
        alt="A river"
        width={900}
        height={1100}
      />,
    );
    const root = container.firstElementChild as HTMLElement;
    assert.equal(ref.current, root);
    assert.ok(root.classList.contains("anwyn-dust") && root.classList.contains("c"));
    assert.equal(root.style.color, "red");
    assert.equal(root.dataset.x, "1");
    const img = root.querySelector<HTMLImageElement>("img");
    assert.ok(img);
    assert.equal(img.getAttribute("alt"), "A river");
    assert.equal(img.getAttribute("width"), "900");
    assert.equal(img.getAttribute("height"), "1100");
    assert.equal(img.getAttribute("loading"), "lazy");
  });

  it("without a 2D context falls back to the plain picture, with no button and no frames", () => {
    const { container, unmount } = render(<Dust src="/a.jpg" alt="x" />);
    const root = container.firstElementChild as HTMLElement;
    assert.equal(root.dataset.anwynState, "fallback");
    assert.equal(root.querySelector("button"), null);
    assert.equal(frames.pending(), 0);
    unmount();
    assertClean();
  });

  it("touch=blow sets data-anwyn-touch", () => {
    const { container } = render(<Dust src="/a.jpg" alt="x" touch="blow" />);
    assert.equal((container.firstElementChild as HTMLElement).dataset.anwynTouch, "blow");
  });

  it("writes the focus point", () => {
    const { container } = render(<Dust src="/a.jpg" alt="x" focus={[0, 1]} />);
    assert.equal((container.firstElementChild as HTMLElement).style.getPropertyValue("--anwyn-dust-focus"), "0% 100%");
  });

  it("works in StrictMode and cleans up", () => {
    const { unmount } = render(
      <StrictMode>
        <Dust src="/a.jpg" alt="x" />
      </StrictMode>,
    );
    unmount();
    assertClean();
  });
});
