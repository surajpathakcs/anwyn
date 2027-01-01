import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { hear } from "../../test/hear";
import { assertClean, frames, resetStubs, resize, setMedia } from "../../test/stubs";
import { Signature, type SignatureHandle, type SignatureValue } from "./index";

const pad = (): Element => screen.getByRole("img");
const paths = (): number => pad().querySelectorAll("path[d]").length;
const hidden = (): HTMLSelectElement => {
  const input = document.querySelector("select");
  assert.ok(input);
  return input;
};
const scribble = (pointerId = 1, button = 0): void => {
  resize(pad(), 500, 200);
  fireEvent.pointerDown(pad(), { pointerId, button, clientX: 40, clientY: 100 });
  fireEvent.pointerMove(pad(), { pointerId, clientX: 90, clientY: 80 });
  fireEvent.pointerMove(pad(), { pointerId, clientX: 160, clientY: 120 });
  fireEvent.pointerUp(pad(), { pointerId, clientX: 160, clientY: 120 });
};

describe("Signature", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("draws strokes, says so, and undo brings a cleared one back", () => {
    const seen: (SignatureValue | null)[] = [];
    const handle = createRef<SignatureHandle>();
    const ref = createRef<HTMLDivElement>();
    const { unmount } = render(
      <StrictMode>
        <Signature ref={ref} className="c" label="Guest" name="sig" handle={handle} onChange={(v) => seen.push(v)} />
      </StrictMode>,
    );
    assert.equal(ref.current?.className, "anwyn-signature c");
    assert.ok(screen.getByRole("group", { name: "Guest" }) === ref.current);
    assert.equal(pad().getAttribute("aria-label"), "Not signed");
    act(() => scribble());
    act(() => scribble());
    assert.equal(pad().getAttribute("aria-label"), "Signed, 2 strokes");
    assert.equal(paths(), 2);
    assert.equal(seen.at(-1)?.strokes, 2);
    assert.equal(hidden().value, handle.current?.toSVG());
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    assert.equal(handle.current?.toSVG(), null);
    assert.equal(seen.at(-1), null);
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    assert.equal(paths(), 2);
    act(() => handle.current?.undo());
    act(() => handle.current?.undo());
    assert.equal(pad().getAttribute("aria-label"), "Not signed");
    assert.equal(screen.queryByRole("button", { name: "Undo" }), null);
    unmount();
    assertClean();
  });

  it("ignores a second finger and the right button", () => {
    render(<Signature label="Guest" />);
    act(() => scribble(1, 2));
    assert.equal(paths(), 0);
    resize(pad(), 500, 200);
    fireEvent.pointerDown(pad(), { pointerId: 1, button: 0, clientX: 10, clientY: 10 });
    fireEvent.pointerDown(pad(), { pointerId: 2, button: 0, clientX: 90, clientY: 90 });
    fireEvent.pointerUp(pad(), { pointerId: 2, clientX: 90, clientY: 90 });
    assert.equal(paths(), 0);
    act(() => frames.step());
    assert.equal(paths(), 1);
    act(() => {
      fireEvent.pointerUp(pad(), { pointerId: 1, clientX: 10, clientY: 10 });
    });
    assert.equal(paths(), 1);
  });

  it("can be typed, safely, and a reset empties it", async () => {
    render(
      <form>
        <Signature label="Guest" name="sig" />
      </form>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Type it instead" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Your name" }), { target: { value: "Ada <Ross>" } });
    assert.match(hidden().value, />Ada &#60;Ross&#62;<\/text>/);
    act(() => document.querySelector("form")?.reset());
    await waitFor(() => assert.equal(hidden().value, ""));
  });

  it("holds a form back until signed, in its own words", () => {
    render(
      <form>
        <Signature label="Guest" name="sig" required />
      </form>,
    );
    const form = document.querySelector("form");
    act(() => void form?.checkValidity());
    assert.equal(document.querySelector("[data-anwyn-open]")?.textContent, "Please sign here.");
    assert.ok(document.activeElement === screen.getByRole("button", { name: "Type it instead" }));
    act(() => scribble());
    assert.equal(form?.checkValidity(), true);
    assert.equal(document.querySelector("[data-anwyn-open]"), null);
  });

  it("clears at once when motion is unwelcome, and schedules nothing", () => {
    setMedia("(prefers-reduced-motion: reduce)", true);
    const handle = createRef<SignatureHandle>();
    render(<Signature label="Guest" handle={handle} />);
    act(() => scribble());
    act(() => handle.current?.clear());
    assert.equal(document.querySelector(".anwyn-signature-leaving"), null);
    act(() => frames.step());
    assert.equal(frames.pending(), 0);
  });

  it("does nothing when disabled, and offers no typing when told not to", () => {
    render(<Signature label="Guest" disabled typed={false} />);
    act(() => scribble());
    assert.equal(paths(), 0);
    assert.equal(screen.queryByRole("button"), null);
  });

  it("tells its form of each stroke, and not of a reset", () => {
    render(
      <form>
        <Signature label="Guest" name="sig" />
      </form>,
    );
    const heard = hear();
    act(() => scribble());
    act(() => scribble());
    assert.equal(heard.length, 2);
    assert.match(heard[0], /^sig=<svg/);
    act(() => document.querySelector("form")?.reset());
    assert.equal(hidden().value, "");
    assert.equal(heard.length, 2);
  });
});
