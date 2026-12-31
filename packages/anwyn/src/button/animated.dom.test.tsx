import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, type ReactElement } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, frames, intersect, resetStubs, setMedia } from "../../test/stubs";
import {
  Button,
  ExpandButton,
  GlassButton,
  HoldButton,
  LikeButton,
  LiquidButton,
  MagneticButton,
  MorphButton,
  PourButton,
  RollButton,
  SlideButton,
} from "./index";

const wait = (ms: number): Promise<void> => act(() => new Promise<void>((r) => void setTimeout(r, ms)));
const button = (): HTMLElement => screen.getByRole("button");

describe("the animated buttons", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("roll, liquid, pour, glass and expand keep one plain name, as buttons and as links", () => {
    for (const [Piece, props] of [
      [RollButton, {}],
      [LiquidButton, {}],
      [PourButton, {}],
      [GlassButton, {}],
      [ExpandButton, { icon: <svg /> }],
    ] as const) {
      const ref = createRef<HTMLButtonElement>();
      const Any = Piece as typeof RollButton;
      render(
        <Any {...props} ref={ref} className="c">
          Go now
        </Any>,
      );
      assert.equal(screen.getByRole("button", { name: "Go now" }), ref.current);
      assert.ok(ref.current?.classList.contains("c"));
      cleanup();
      render(
        <Any {...props} href="/x">
          Go now
        </Any>,
      );
      assert.equal(screen.getByRole("link", { name: "Go now" }).getAttribute("href"), "/x");
      cleanup();
    }
  });

  it("morph says whether it's pressed, or expanded if you do", () => {
    const { rerender } = render(<MorphButton icon="play" label="Play" pressed />);
    assert.equal(screen.getByRole("button", { name: "Play" }).getAttribute("aria-pressed"), "true");
    rerender(<MorphButton icon="menu" label="Menu" pressed aria-expanded />);
    assert.equal(button().getAttribute("aria-pressed"), null);
    assert.equal(button().getAttribute("aria-expanded"), "true");
  });

  it("like says whether it's liked, counts, and lets petals go only when pressed", () => {
    const heard: boolean[] = [];
    const like = (liked: boolean, count: number) => (
      <LikeButton liked={liked} count={count} onLikedChange={(next) => heard.push(next)} />
    );
    const petals = (): Element | null => document.querySelector(".anwyn-button-petals");
    const { rerender } = render(like(true, 8));
    assert.equal(petals(), null);
    fireEvent.click(button());
    rerender(like(false, 7));
    fireEvent.click(button());
    rerender(like(true, 8));
    assert.deepEqual(heard, [false, true]);
    assert.ok(petals());
    assert.equal(screen.getByRole("button", { name: "Like, 8" }).getAttribute("aria-pressed"), "true");
  });

  it("magnetic follows a mouse in reach, and not with reduced motion", () => {
    const { unmount } = render(<MagneticButton strength={0.5}>Hi</MagneticButton>);
    button().getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 40 }) as DOMRect;
    act(() => intersect(button(), true));
    fireEvent.pointerMove(document, { pointerType: "mouse", clientX: 70, clientY: 20 });
    act(() => frames.run(3));
    assert.ok(parseFloat(button().style.getPropertyValue("--anwyn-button-lean-x")) > 0);
    unmount();
    assertClean();
    setMedia("(prefers-reduced-motion: reduce)", true);
    render(<MagneticButton>Hi</MagneticButton>);
    fireEvent.pointerMove(document, { pointerType: "mouse", clientX: 10, clientY: 10 });
    assert.equal(button().style.getPropertyValue("--anwyn-button-lean-x"), "");
  });

  it("hold confirms after the time, and not a moment before", async () => {
    let confirmed = 0;
    render(
      <HoldButton hold={400} onConfirm={() => confirmed++}>
        Delete
      </HoldButton>,
    );
    assert.equal(
      document.getElementById(button().getAttribute("aria-describedby") ?? "")?.textContent,
      "Press and hold to confirm",
    );
    fireEvent.pointerDown(button(), { button: 0 });
    assert.ok(button().hasAttribute("data-anwyn-holding"));
    await wait(40);
    fireEvent.pointerUp(button());
    fireEvent.click(button(), { detail: 1 });
    await wait(450);
    assert.equal(confirmed, 0);
    assert.ok(button().hasAttribute("data-anwyn-nudging")); // let go too soon: it says to keep holding
    fireEvent.keyDown(button(), { key: " " });
    fireEvent.keyDown(button(), { key: " ", repeat: true });
    // Looked at as it happens: on a busy machine a set wait can end too soon, or after "done" has gone again.
    for (let i = 0; i < 200 && button().dataset.anwynState !== "done"; i++) await wait(10);
    fireEvent.keyUp(button(), { key: " " });
    assert.equal(confirmed, 1);
    assert.equal(button().dataset.anwynState, "done");
    assert.ok(!button().hasAttribute("data-anwyn-nudging"));
  });

  it("hold takes a plain press from a screen reader, but not when disabled", () => {
    let confirmed = 0;
    const confirm = () => confirmed++;
    const { rerender } = render(<HoldButton onConfirm={confirm}>Delete</HoldButton>);
    rerender(
      <HoldButton onConfirm={confirm} disabled>
        Delete
      </HoldButton>,
    );
    fireEvent.pointerDown(button(), { button: 0 });
    assert.ok(!button().hasAttribute("data-anwyn-holding"));
    rerender(<HoldButton onConfirm={confirm}>Delete</HoldButton>);
    fireEvent.click(button(), { detail: 0 });
    assert.equal(confirmed, 1);
  });

  it("hold leaves nothing running when it unmounts mid-hold", () => {
    const { unmount } = render(<HoldButton onConfirm={() => assert.fail()}>Delete</HoldButton>);
    fireEvent.pointerDown(button(), { button: 0 });
    unmount();
    assertClean();
  });

  it("slide's knob can be pressed instead of dragged", async () => {
    let confirmed = 0;
    const ref = createRef<HTMLDivElement>();
    render(
      <SlideButton ref={ref} className="c" labels={{ done: "Paid" }} onConfirm={() => confirmed++}>
        Slide to pay
      </SlideButton>,
    );
    assert.ok(ref.current?.classList.contains("c"));
    fireEvent.click(screen.getByRole("button", { name: "Slide to pay" }), { detail: 0 });
    assert.equal(ref.current?.style.getPropertyValue("--slide"), "1.0000");
    await wait(20);
    assert.equal(confirmed, 1);
    assert.equal(screen.getByRole("status").textContent, "Paid");
  });

  it("slide: follows a status it is given, and goes home when confirming led to nothing", async () => {
    let confirmed = 0;
    const ref = createRef<HTMLDivElement>();
    const slide = (status: "idle" | "busy" | "failed"): ReactElement => (
      <SlideButton ref={ref} status={status} onConfirm={() => confirmed++}>
        Slide to pay
      </SlideButton>
    );
    const at = (): string | undefined => ref.current?.style.getPropertyValue("--slide");
    const { rerender } = render(slide("idle"));
    fireEvent.click(button(), { detail: 0 });
    await wait(0);
    assert.equal(at(), "0.0000");
    // A key that's held down presses once: the browser makes no click of a key press that was prevented.
    assert.equal(fireEvent.keyDown(button(), { key: "Enter" }), true);
    assert.equal(fireEvent.keyDown(button(), { key: "Enter", repeat: true }), false);
    rerender(slide("busy"));
    fireEvent.click(button(), { detail: 0 });
    assert.equal(confirmed, 1);
    assert.equal(button().getAttribute("aria-disabled"), "true");
    rerender(slide("idle"));
    // Dragged to the end, but something else began before it was let go.
    const knob = button();
    knob.setPointerCapture = () => undefined;
    Object.defineProperty(ref.current, "clientWidth", { value: 200, configurable: true });
    fireEvent.pointerDown(knob, { button: 0, clientX: 0 });
    fireEvent.pointerMove(knob, { clientX: 300 });
    assert.equal(at(), "1.0000");
    rerender(slide("busy"));
    fireEvent.pointerUp(knob);
    assert.equal(confirmed, 1);
    rerender(slide("failed"));
    assert.equal(at(), "0.0000");
    fireEvent.click(button(), { detail: 0 });
    assert.equal(confirmed, 2);
  });

  it("roll and liquid can be a finished link", () => {
    for (const Piece of [RollButton, LiquidButton]) {
      render(<Piece render={<a href="#tour" />}>Take the tour</Piece>);
      assert.equal(screen.getByRole("link").getAttribute("href"), "#tour");
      cleanup();
    }
  });

  it("tell TypeScript what a finished link's onClick is given", () => {
    const heard: string[] = [];
    const link = <a href="#tour" />;
    render(
      <>
        <Button render={<a href="#tour" />} onClick={(event) => heard.push(event.currentTarget.hash)}>
          One
        </Button>
        <LiquidButton render={<a href="#tour" />} onClick={(event) => heard.push(event.currentTarget.hash)}>
          Two
        </LiquidButton>
        <PourButton render={link} onClick={(event) => heard.push(event.currentTarget.hash)}>
          Three
        </PourButton>
        <MagneticButton onClick={(event) => heard.push(event.currentTarget.type)}>Four</MagneticButton>
      </>,
    );
    for (const el of [...screen.getAllByRole("link"), button()]) fireEvent.click(el);
    assert.deepEqual(heard, ["#tour", "#tour", "#tour", "button"]);
  });
});
