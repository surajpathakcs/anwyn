import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode, createRef } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, frames, intersect, resetStubs, resize } from "../../test/stubs";
import { Globe } from "./index";

const places = [
  { id: "a", at: [57, -6], label: "Skye", content: <a href="#x">Four rooms</a> },
  { id: "b", at: [27.7, 85.3], label: "Kathmandu", content: "12 guests" },
] as const;
const noon = new Date(Date.UTC(2026, 5, 21, 12));

/** Puts it on the page at a size, as a browser would. */
const seen = (root: HTMLElement): void => {
  const part = (name: string): Element => root.querySelector(name) ?? root;
  act(() => {
    resize(part(".anwyn-globe-canvas"), 400, 400);
    resize(part(".anwyn-globe-tags"), 400, 400);
    intersect(part(".anwyn-globe-stage"), true);
    frames.run(3);
  });
};
const button = (name: RegExp): HTMLElement => screen.getByRole("button", { name });
const facing = (): number => Number(screen.getByRole("slider").getAttribute("aria-valuenow"));

describe("Globe", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("passes native props and ref to the root", () => {
    const ref = createRef<HTMLDivElement>();
    render(<Globe ref={ref} label="Guests" className="c" id="g" style={{ color: "red" }} />);
    const root = screen.getByRole("group", { name: "Guests" });
    assert.equal(ref.current, root);
    assert.ok(root.classList.contains("c") && root.id === "g" && root.style.color === "red");
  });

  it("chooses by name, turns to it, says so once, and lets go when pressed again or on Escape", () => {
    const said: (string | null)[] = [];
    const { container } = render(
      <Globe label="x" places={places} sun={noon} defaultSelected="a" onSelectedChange={(id) => said.push(id)} />,
    );
    seen(container.firstElementChild as HTMLElement);
    fireEvent.click(button(/Kathmandu/));
    act(() => frames.run(400));
    assert.ok(Math.abs(facing() - 85) <= 1, String(facing()));
    assert.ok(screen.getByText("12 guests"));
    fireEvent.click(button(/Kathmandu/));
    fireEvent.click(button(/Skye/));
    screen.getByRole("link").focus();
    fireEvent.keyDown(screen.getByRole("link"), { key: "Escape" });
    assert.deepEqual(said, ["b", null, "a", null]);
    assert.ok(document.activeElement === button(/Skye/), "the focus doesn't fall to the page");
  });

  it("shows only what the app says when it keeps the choice", () => {
    render(<Globe label="x" places={places} selected="a" />);
    fireEvent.click(button(/Kathmandu/));
    assert.equal(button(/Skye/).getAttribute("aria-pressed"), "true");
    assert.equal(button(/Kathmandu/).getAttribute("aria-pressed"), "false");
  });

  it("turns with the arrow keys", () => {
    const { container } = render(<Globe label="x" places={places} defaultSelected="a" />);
    seen(container.firstElementChild as HTMLElement);
    const before = facing();
    fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowRight" });
    act(() => frames.run(400));
    assert.equal(facing(), before + 15);
  });

  it("says where an arrow key or a name turns it at once, and never past 180", () => {
    const { container } = render(<Globe label="x" places={places} defaultSelected="b" />);
    seen(container.firstElementChild as HTMLElement);
    const before = facing();
    const said: number[] = [];
    for (let i = 0; i < 24; i++) {
      fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowRight" });
      said.push(facing());
    }
    assert.equal(said[0], before + 15);
    assert.ok(Math.min(...said) >= -180 && Math.max(...said) <= 180, said.join());
    assert.equal(facing(), before, "once round");
    fireEvent.click(button(/Skye/));
    assert.equal(facing(), -6);
    act(() => frames.run(400));
    assert.equal(facing(), -6);
  });

  it("leaves a finger's way up and down to the page, and follows one that goes sideways", () => {
    const { container } = render(<Globe label="x" places={places} />);
    seen(container.firstElementChild as HTMLElement);
    const ball = screen.getByRole("slider");
    const stage = container.querySelector(".anwyn-globe-stage") ?? ball;
    act(() => resize(ball, 400, 400));
    const before = facing();
    const swipe = (dx: number, dy: number): boolean => {
      const at = (i: number) => ({
        clientX: 200 + dx * i,
        clientY: 200 + dy * i,
        pointerId: 1,
        pointerType: "touch",
        isPrimary: true,
        buttons: 1,
      });
      fireEvent(stage, new PointerEvent("pointerdown", { bubbles: true, ...at(0) }));
      let held = false;
      for (let i = 1; i <= 6; i++) {
        fireEvent(stage, new PointerEvent("pointermove", { bubbles: true, ...at(i) }));
        held ||= stage.hasAttribute("data-anwyn-held");
        act(() => frames.run(2));
      }
      fireEvent(stage, new PointerEvent("pointercancel", { bubbles: true, ...at(6) }));
      act(() => frames.run(400));
      return held;
    };
    assert.equal(swipe(3, -12), false);
    assert.equal(facing(), before);
    assert.equal(swipe(-12, 3), true);
    assert.notEqual(facing(), before);
  });

  it("keeps the focus when the place that has it goes", () => {
    const { rerender } = render(<Globe label="x" places={places} defaultSelected="b" />);
    button(/Kathmandu/).focus();
    rerender(<Globe label="x" places={places.slice(0, 1)} />);
    assert.ok(document.activeElement === button(/Skye/));
    rerender(<Globe label="x" />);
    assert.ok(document.activeElement === screen.getByRole("slider"));
    // Not when it was somewhere else.
    rerender(<Globe label="x" places={places} />);
    button(/Skye/).focus();
    button(/Skye/).blur();
    rerender(<Globe label="x" places={places.slice(1)} />);
    assert.ok(document.activeElement === document.body);
  });

  it("takes a date that isn't one for now, and says so", (t) => {
    const warn = t.mock.method(console, "warn", () => undefined);
    render(<Globe label="x" places={places} sun={new Date(NaN)} />);
    assert.ok(button(/Skye.*(by day|at dusk|by night)/));
    assert.match(String(warn.mock.calls[0]?.arguments[0]), /invalid date/);
  });

  it("says the light at each place in words, in the app's own if it has them", () => {
    render(<Globe label="x" places={places} sun={noon} labels={{ light: (light) => `[${light}]` }} />);
    assert.ok(button(/Skye.*\[day\]/));
    assert.ok(button(/Kathmandu.*\[day\]/));
  });

  it("stands places that change, go, or are nowhere, and routes to nowhere", () => {
    const routes = [
      { from: "a", to: "gone" },
      { from: "a", to: "a" },
      { from: "b", to: "a" },
    ];
    const { container, rerender } = render(
      <Globe label="x" places={places} routes={routes} defaultSelected="gone" sun={noon} />,
    );
    seen(container.firstElementChild as HTMLElement);
    assert.equal(screen.getAllByText(/^From /).length, 1);
    rerender(<Globe label="x" places={places.slice(1)} routes={routes} sun={noon} />);
    act(() => frames.run(3));
    rerender(<Globe label="x" sun={false} />);
    act(() => frames.run(3));
    assert.equal(screen.queryAllByRole("button").length, 0);
  });

  it("without WebGL keeps the still picture and rests", () => {
    const { container } = render(<Globe label="x" places={places} sun={noon} />);
    const root = container.firstElementChild as HTMLElement;
    seen(root);
    act(() => frames.run(400));
    assert.equal(root.querySelector<HTMLElement>(".anwyn-globe-stage")?.dataset.anwynState, "still");
    assert.match(root.querySelector("img")?.src ?? "", /^data:image/);
    assert.equal(frames.pending(), 0);
  });

  it("leaves nothing behind", () => {
    const { container, unmount } = render(
      <StrictMode>
        <Globe label="x" places={places} turn />
      </StrictMode>,
    );
    seen(container.firstElementChild as HTMLElement);
    unmount();
    assertClean();
  });
});
