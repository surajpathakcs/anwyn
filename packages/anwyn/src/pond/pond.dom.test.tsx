import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode, createRef } from "react";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { assertClean, resetStubs } from "../../test/stubs";
import { Pond } from "./index";

describe("Pond", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("passes className, style, rest props and ref to the root", () => {
    const ref = createRef<HTMLDivElement>();
    const { container, getByAltText } = render(
      <Pond
        ref={ref}
        className="c"
        style={{ color: "red" }}
        data-x="1"
        src="/a.jpg"
        alt="A pond"
        width={900}
        height={1100}
      />,
    );
    const root = container.firstElementChild as HTMLElement;
    assert.equal(ref.current, root);
    assert.ok(root.classList.contains("anwyn-pond") && root.classList.contains("c"));
    assert.equal(root.style.color, "red");
    assert.equal(root.dataset.x, "1");
    assert.equal(root.style.getPropertyValue("--anwyn-pond-focus"), "50% 50%");
    const img = getByAltText("A pond");
    assert.equal(img.getAttribute("alt"), "A pond");
    assert.equal(img.getAttribute("loading"), "lazy");
  });

  it("without WebGL falls back to the plain picture, with no button", async () => {
    // jsdom reports an image with no loaded data as complete; say it's still loading so `load` is what counts.
    const proto = HTMLImageElement.prototype;
    const original = Object.getOwnPropertyDescriptor(proto, "complete");
    Object.defineProperty(proto, "complete", { get: () => false, configurable: true });
    const { container, getByAltText } = render(<Pond src="/a.jpg" alt="x" />);
    const root = container.firstElementChild as HTMLElement;
    await act(async () => {
      fireEvent.load(getByAltText("x"));
      await Promise.resolve();
    });
    if (original) Object.defineProperty(proto, "complete", original);
    assert.equal(root.dataset.anwynState, "fallback");
    assert.equal(root.querySelector("button"), null);
  });

  it("names the stone button from stoneLabel", () => {
    const { getByRole } = render(<Pond src="/a.jpg" alt="x" stoneLabel="Throw a pebble" />);
    assert.ok(getByRole("button", { name: "Throw a pebble" }));
  });

  it("theme and touch land on the root", () => {
    const { container } = render(<Pond src="/a.jpg" alt="x" theme="dark" touch="ripple" />);
    const root = container.firstElementChild as HTMLElement;
    assert.equal(root.dataset.anwynTheme, "dark");
    assert.equal(root.dataset.anwynTouch, "ripple");
  });

  it("keeps a link in content mode clickable", () => {
    let clicked = false;
    const { getByText, container } = render(
      <Pond>
        <a
          href="#x"
          onClick={(e) => {
            e.preventDefault();
            clicked = true;
          }}
        >
          Read on
        </a>
      </Pond>,
    );
    fireEvent.click(getByText("Read on"));
    assert.ok(clicked);
    assert.equal((container.firstElementChild as HTMLElement).dataset.anwynState, "fallback");
  });

  it("works in StrictMode and leaves nothing behind", () => {
    const { unmount } = render(
      <StrictMode>
        <Pond>text</Pond>
      </StrictMode>,
    );
    unmount();
    assertClean();
  });

  it("leaves nothing behind after unmount in image mode", () => {
    const { unmount } = render(<Pond src="/a.jpg" alt="x" />);
    unmount();
    assertClean();
  });
});
